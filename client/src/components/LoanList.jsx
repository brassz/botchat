import { CheckCircle2, Circle } from 'lucide-react'

const LoanList = ({ loans, selectedLoans, onSelectLoan, onSelectAll, loading }) => {
  const formatCurrency = (value) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value)
  }

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A'
    // Criar data e usar componentes locais para evitar problemas de fuso horário
    const date = new Date(dateString + 'T00:00:00') // Adicionar hora para evitar problemas de UTC
    const day = String(date.getDate()).padStart(2, '0')
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const year = date.getFullYear()
    return `${day}/${month}/${year}`
  }

  const getStatusBadge = (loan) => {
    if (!loan.due_date && !loan.first_due_date) {
      return <span className="px-2 py-1 bg-gray-500 text-white text-xs rounded">Sem data</span>
    }
    
    // Usar data local para comparação
    const today = new Date()
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
    
    const dueDateStr = (loan.due_date || loan.first_due_date).split('T')[0] // Pegar apenas a data (YYYY-MM-DD)
    
    if (dueDateStr < todayStr) {
      return <span className="px-2 py-1 bg-red-500 text-white text-xs rounded">Vencido</span>
    } else if (dueDateStr === todayStr) {
      return <span className="px-2 py-1 bg-yellow-500 text-white text-xs rounded">Vence Hoje</span>
    } else {
      return <span className="px-2 py-1 bg-green-500 text-white text-xs rounded">Ativo</span>
    }
  }

  if (loading) {
    return (
      <div className="glass rounded-2xl p-8 text-center text-white">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto"></div>
        <p className="mt-4">Carregando empréstimos...</p>
      </div>
    )
  }

  if (loans.length === 0) {
    return (
      <div className="glass rounded-2xl p-8 text-center text-white">
        <p>Nenhum empréstimo encontrado</p>
      </div>
    )
  }

  return (
    <div className="glass rounded-2xl p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold text-white">Empréstimos</h2>
        <button
          onClick={onSelectAll}
          className="text-white/80 hover:text-white text-sm flex items-center gap-2"
        >
          {selectedLoans.length === loans.length ? (
            <>
              <CheckCircle2 className="w-4 h-4" />
              Desmarcar Todos
            </>
          ) : (
            <>
              <Circle className="w-4 h-4" />
              Selecionar Todos
            </>
          )}
        </button>
      </div>

      <div className="space-y-3 max-h-[600px] overflow-y-auto">
        {loans.map((loan) => {
          const isSelected = selectedLoans.includes(loan.id)
          const client = loan.clients || {}

          return (
            <div
              key={loan.id}
              onClick={() => onSelectLoan(loan.id)}
              className={`p-4 rounded-lg cursor-pointer transition-all ${
                isSelected
                  ? loan.isInstallment 
                    ? 'bg-purple-500/30 border-2 border-purple-400'
                    : 'bg-blue-500/30 border-2 border-blue-400'
                  : loan.isInstallment
                    ? 'bg-purple-500/10 border-2 border-purple-500/30 hover:bg-purple-500/20'
                    : 'bg-white/10 border-2 border-transparent hover:bg-white/20'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    {isSelected ? (
                      <CheckCircle2 className={`w-5 h-5 ${loan.isInstallment ? 'text-purple-400' : 'text-blue-400'}`} />
                    ) : (
                      <Circle className="w-5 h-5 text-white/50" />
                    )}
                    <h3 className="font-semibold text-white">{client.name || 'Cliente'}</h3>
                    {loan.isInstallment ? (
                      <span className="px-2 py-1 bg-purple-500 text-white text-xs rounded font-semibold">
                        📦 Parcelamento
                      </span>
                    ) : (
                      <span className="px-2 py-1 bg-blue-500 text-white text-xs rounded font-semibold">
                        💰 Empréstimo
                      </span>
                    )}
                    {getStatusBadge(loan)}
                  </div>
                  
                  <div className="ml-7 space-y-1 text-sm text-white/80">
                    <p>
                      <span className="font-semibold">Telefone:</span> {client.phone || 'N/A'}
                    </p>
                    <p>
                      <span className="font-semibold">Vencimento:</span> {formatDate(loan.due_date || loan.first_due_date)}
                    </p>
                    {loan.isInstallment && loan.total_installments && (
                      <p>
                        <span className="font-semibold">Parcelas:</span>{' '}
                        {loan.paid_installments || 0} de {loan.total_installments} pagas
                        {' '}({loan.remaining_installments || 0} restantes)
                      </p>
                    )}
                    <div className="flex gap-4 flex-wrap">
                      <p>
                        <span className="font-semibold">Valor Restante:</span>{' '}
                        {formatCurrency(loan.remainingAmount || loan.total_amount || loan.amount)}
                      </p>
                      {loan.fine > 0 && (
                        <p>
                          <span className="font-semibold">Multa:</span>{' '}
                          {formatCurrency(loan.fine)}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default LoanList

