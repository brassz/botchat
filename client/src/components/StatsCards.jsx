import { Send, CheckCircle, XCircle, Clock, DollarSign, Users } from 'lucide-react'

const StatsCards = ({ stats, loans }) => {
  const cards = [
    {
      title: 'Total de Empréstimos',
      value: loans.length,
      icon: Users,
      color: 'bg-blue-500',
      bgColor: 'bg-blue-500/20'
    },
    {
      title: 'Enviadas',
      value: stats.sent || 0,
      icon: CheckCircle,
      color: 'bg-green-500',
      bgColor: 'bg-green-500/20'
    },
    {
      title: 'Falhas',
      value: stats.failed || 0,
      icon: XCircle,
      color: 'bg-red-500',
      bgColor: 'bg-red-500/20'
    },
    {
      title: 'Na Fila',
      value: stats.pending || stats.queueLength || 0,
      icon: Clock,
      color: 'bg-yellow-500',
      bgColor: 'bg-yellow-500/20'
    },
    {
      title: 'Total Enviado',
      value: stats.total || 0,
      icon: Send,
      color: 'bg-purple-500',
      bgColor: 'bg-purple-500/20'
    },
    {
      title: 'Valor Total',
      value: formatCurrency(calculateTotalValue(loans)),
      icon: DollarSign,
      color: 'bg-indigo-500',
      bgColor: 'bg-indigo-500/20'
    }
  ]

  function formatCurrency(value) {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value)
  }

  function calculateTotalValue(loans) {
    return loans.reduce((sum, loan) => {
      return sum + (parseFloat(loan.totalDue || loan.total_amount || 0))
    }, 0)
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
      {cards.map((card, index) => {
        const Icon = card.icon
        return (
          <div
            key={index}
            className={`glass rounded-xl p-4 ${card.bgColor} border border-white/20`}
          >
            <div className="flex items-center justify-between mb-2">
              <Icon className={`w-6 h-6 ${card.color.replace('bg-', 'text-')}`} />
            </div>
            <p className="text-white/60 text-xs mb-1">{card.title}</p>
            <p className="text-white text-xl font-bold">{card.value}</p>
          </div>
        )
      })}
    </div>
  )
}

export default StatsCards

