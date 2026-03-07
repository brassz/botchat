import { useState, useEffect } from 'react'
import axios from 'axios'
import { Send, RefreshCw, CheckCircle2, Circle, Bell } from 'lucide-react'
import CompanySelector from './CompanySelector'
import InstanceSelector from './InstanceSelector'
import QueueStatus from './QueueStatus'
import MessageLog from './MessageLog'
const API_URL = import.meta.env.VITE_API_URL || (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3002')

// Usamos a mesma estrutura de empresas do backend - o texto de preview será gerado no front com dados mock ou via API
const RemindersTab = ({ socket, whatsappStatus, selectedCompany, selectedInstance, onSelectCompany, onSelectInstance }) => {
  const [loans, setLoans] = useState([])
  const [selectedLoans, setSelectedLoans] = useState([])
  const [loading, setLoading] = useState(false)
  const [stats, setStats] = useState({
    total: 0,
    sent: 0,
    failed: 0,
    pending: 0,
    queueLength: 0,
    processing: false
  })
  const [messageLog, setMessageLog] = useState([])
  const [previewLoan, setPreviewLoan] = useState(null)

  useEffect(() => {
    fetchLoans()
  }, [selectedCompany])

  useEffect(() => {
    if (socket) {
      socket.on('queue-event', (event) => {
        if (event.type === 'stopped') {
          setStats(event.stats)
        } else if (event.type === 'processing') {
          setMessageLog(prev => [{
            id: Date.now(),
            type: 'processing',
            clientName: event.item?.loan?.clients?.name || 'Cliente',
            timestamp: new Date().toISOString()
          }, ...prev])
        } else if (event.type === 'sent') {
          setMessageLog(prev => [{
            id: Date.now(),
            type: 'sent',
            clientName: event.item?.loan?.clients?.name || 'Cliente',
            timestamp: new Date().toISOString()
          }, ...prev])
        } else if (event.type === 'failed') {
          setMessageLog(prev => [{
            id: Date.now(),
            type: 'failed',
            clientName: event.item?.loan?.clients?.name || 'Cliente',
            error: event.item?.error,
            timestamp: new Date().toISOString()
          }, ...prev])
        }
        setStats(event.stats || stats)
      })
      socket.on('stats', (newStats) => setStats(newStats || {}))
    }
    return () => {
      if (socket) {
        socket.off('queue-event')
        socket.off('stats')
      }
    }
  }, [socket])

  const fetchLoans = async () => {
    try {
      setLoading(true)
      const response = await axios.get(`${API_URL}/api/loans/due-tomorrow`, {
        params: { company: selectedCompany }
      })
      if (response.data.success) {
        setLoans(response.data.data || [])
        setSelectedLoans([])
        setPreviewLoan(null)
      }
    } catch (error) {
      console.error('Erro ao buscar lembretes:', error)
      alert('Erro ao buscar empréstimos que vencem amanhã: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  const fetchStats = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/queue/stats`)
      if (response.data.success) {
        setStats(response.data.stats || {})
      }
    } catch (error) {
      console.error('Erro ao buscar estatísticas:', error)
    }
  }

  useEffect(() => {
    fetchStats()
    const interval = setInterval(fetchStats, 5000)
    return () => clearInterval(interval)
  }, [])

  const handleStopQueue = async () => {
    if (!window.confirm('Interromper o envio de mensagens?')) return
    try {
      await axios.post(`${API_URL}/api/queue/stop`)
      fetchStats()
    } catch (err) {
      alert('Erro ao interromper: ' + (err.response?.data?.error || err.message))
    }
  }

  const handleSelectLoan = (loanId) => {
    setSelectedLoans(prev =>
      prev.includes(loanId) ? prev.filter(id => id !== loanId) : [...prev, loanId]
    )
  }

  const handleSelectAll = () => {
    if (selectedLoans.length === loans.length) {
      setSelectedLoans([])
      setPreviewLoan(null)
    } else {
      setSelectedLoans(loans.map(l => l.id))
      setPreviewLoan(loans[0] || null)
    }
  }

  const handleSendReminders = async () => {
    if (selectedLoans.length === 0) {
      alert('Selecione pelo menos um cliente para enviar o lembrete.')
      return
    }
    if (!whatsappStatus) {
      alert('WhatsApp não está conectado. Por favor, inicialize primeiro.')
      return
    }
    try {
      const loansToSend = loans.filter(l => selectedLoans.includes(l.id))
      const response = await axios.post(`${API_URL}/api/queue/add`, {
        loans: loansToSend,
        companyKey: selectedCompany,
        delayMinutes: 5,
        messageType: 'reminder'
      })
      if (response.data.success) {
        alert(`${response.data.message}`)
        setSelectedLoans([])
        setPreviewLoan(null)
        fetchStats()
      }
    } catch (error) {
      console.error('Erro ao enviar lembretes:', error)
      alert('Erro ao enviar lembretes: ' + error.message)
    }
  }

  const getPreviewMessage = (loan) => {
    const company = {
      franca: { name: 'FRANCACRED - XPCRED', pixBank: 'CNPJ', pixName: 'Tuane Carla Mendes Tomaz', pixKey: '54413674000147' },
      litoral: { name: 'LITORAL CRED', pixBank: 'COOP SICREDI', pixName: 'Fabiana Cristina Muniz Veronezi', pixKey: '16988037753' },
      mogiana: { name: 'MOGIANA CRED', pixBank: 'Banco do Brasil', pixName: 'Fabiana Cristina Muniz Veronezi', pixKey: 'financeiro.mogiana@outlook.com' },
      imperatriz: { name: 'IMPERATRIZ CRED', pixBank: 'Banco Santander', pixName: 'Fabiana Cristina Muniz Veronezi', pixKey: 'financeiro.n7full@gmail.com' }
    }[selectedCompany] || {}
    const formatDate = (d) => {
      if (!d) return 'N/A'
      const x = new Date((d || '').split('T')[0] + 'T00:00:00')
      return `${String(x.getDate()).padStart(2,'0')}/${String(x.getMonth()+1).padStart(2,'0')}/${x.getFullYear()}`
    }
    const original = parseFloat(loan.original_amount || loan.amount || 0)
    const total = parseFloat(loan.total_amount || loan.amount || 0)
    const interest = total - original
    const totalStr = total.toFixed(2).replace('.', ',')
    const interestStr = interest.toFixed(2).replace('.', ',')
    const dueDate = formatDate(loan.due_date)
    const clientName = loan.clients?.name || 'Cliente'
    return `🔔 *LEMBRETE – ${company.name}*

Olá, ${clientName}!

Este é um *lembrete amigável* de que seu empréstimo vence *amanhã* (${dueDate}).

📅 *Data de vencimento:* ${dueDate}
💵 *Valor total:* R$ ${totalStr}
📊 *Juros:* R$ ${interestStr}
💳 *Pagamento mínimo:* R$ ${interestStr}

💳 *PIX para pagamento*
• Banco: ${company.pixBank}
• Titular: ${company.pixName}
• Chave: ${company.pixKey}

_Este é apenas um lembrete. Não é uma cobrança._
_Realize o pagamento até amanhã para evitar multas._

*Salve este contato oficial da empresa. Qualquer dúvida, entre em contato.*`
  }

  const formatDate = (d) => {
    if (!d) return 'N/A'
    const x = new Date((d || '').split('T')[0] + 'T00:00:00')
    return `${String(x.getDate()).padStart(2,'0')}/${String(x.getMonth()+1).padStart(2,'0')}/${x.getFullYear()}`
  }

  const formatCurrency = (v) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0)

  return (
    <div className="space-y-6">
      <div className="glass rounded-2xl p-4">
        <p className="text-white/90 text-sm">
          🔔 Envie lembretes amigáveis para clientes cujo empréstimo vence <strong>amanhã</strong>.
          O texto deixa claro que é apenas um lembrete e inclui os dados do PIX.
        </p>
      </div>

      <div className="glass rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-6">
            <CompanySelector
              selectedCompany={selectedCompany}
              onSelect={onSelectCompany}
            />
            {onSelectInstance && (
              <InstanceSelector
                selectedInstance={selectedInstance}
                onSelect={onSelectInstance}
              />
            )}
          </div>
          <div className="flex gap-3">
            <button
              onClick={fetchLoans}
              disabled={loading}
              className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg flex items-center gap-2 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Atualizar
            </button>
            <button
              onClick={handleSendReminders}
              disabled={selectedLoans.length === 0 || !whatsappStatus}
              className="px-6 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg flex items-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Send className="w-4 h-4" />
              Enviar Lembretes ({selectedLoans.length})
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="glass rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <Bell className="w-6 h-6" />
                Empréstimos que vencem amanhã
              </h2>
              {loans.length > 0 && (
                <button
                  onClick={handleSelectAll}
                  className="text-white/80 hover:text-white text-sm flex items-center gap-2"
                >
                  {selectedLoans.length === loans.length ? (
                    <><CheckCircle2 className="w-4 h-4" /> Desmarcar Todos</>
                  ) : (
                    <><Circle className="w-4 h-4" /> Selecionar Todos</>
                  )}
                </button>
              )}
            </div>

            {loading ? (
              <div className="py-12 text-center text-white">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto" />
                <p className="mt-4">Carregando...</p>
              </div>
            ) : loans.length === 0 ? (
              <div className="py-12 text-center text-white">
                <p>Nenhum empréstimo vence amanhã.</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[400px] overflow-y-auto">
                {loans.map((loan) => {
                  const isSelected = selectedLoans.includes(loan.id)
                  const client = loan.clients || {}
                  return (
                    <div
                      key={loan.id}
                      onClick={() => {
                        handleSelectLoan(loan.id)
                        setPreviewLoan(loan)
                      }}
                      className={`p-4 rounded-lg cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-amber-500/30 border-2 border-amber-400'
                          : 'bg-white/10 border-2 border-transparent hover:bg-white/20'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        {isSelected ? (
                          <CheckCircle2 className="w-5 h-5 text-amber-400 flex-shrink-0" />
                        ) : (
                          <Circle className="w-5 h-5 text-white/50 flex-shrink-0" />
                        )}
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-white">{client.name || 'Cliente'}</h3>
                          <p className="text-sm text-white/80">Tel: {client.phone || 'N/A'}</p>
                          <p className="text-sm text-white/70">
                            Vencimento: {formatDate(loan.due_date)} • {formatCurrency(loan.total_amount)}
                          </p>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {previewLoan && (
            <div className="glass rounded-2xl p-6">
              <h3 className="text-lg font-bold text-white mb-3">Preview da mensagem</h3>
              <div className="bg-gray-900/80 rounded-lg p-4 text-sm text-white/90 whitespace-pre-wrap font-mono">
                {getPreviewMessage(previewLoan)}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <QueueStatus stats={stats} onStop={handleStopQueue} />
          <MessageLog messages={messageLog} />
        </div>
      </div>
    </div>
  )
}

export default RemindersTab
