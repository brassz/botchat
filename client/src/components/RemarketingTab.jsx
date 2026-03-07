import { useState, useEffect } from 'react'
import axios from 'axios'
import { Send, RefreshCw, CheckCircle2, Circle } from 'lucide-react'
import CompanySelector from './CompanySelector'
import QueueStatus from './QueueStatus'
import MessageLog from './MessageLog'

const API_URL = import.meta.env.VITE_API_URL || (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3002')

const RemarketingTab = ({ socket, whatsappStatus }) => {
  const [selectedCompany, setSelectedCompany] = useState('franca')
  const [paidLoans, setPaidLoans] = useState([])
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

  useEffect(() => {
    fetchPaidLoans()
    fetchStats()
    const interval = setInterval(fetchStats, 5000)
    return () => clearInterval(interval)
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
            clientName: event.item.loan.clients?.name || 'Cliente',
            timestamp: new Date().toISOString()
          }, ...prev])
        } else if (event.type === 'sent') {
          setMessageLog(prev => [{
            id: Date.now(),
            type: 'sent',
            clientName: event.item.loan.clients?.name || 'Cliente',
            timestamp: new Date().toISOString()
          }, ...prev])
        } else if (event.type === 'failed') {
          setMessageLog(prev => [{
            id: Date.now(),
            type: 'failed',
            clientName: event.item.loan.clients?.name || 'Cliente',
            error: event.item.error,
            timestamp: new Date().toISOString()
          }, ...prev])
        }
        setStats(event.stats)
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

  const fetchPaidLoans = async () => {
    try {
      setLoading(true)
      const response = await axios.get(`${API_URL}/api/loans/paid`, {
        params: { company: selectedCompany }
      })
      if (response.data.success) {
        setPaidLoans(response.data.data)
        setSelectedLoans([])
      }
    } catch (error) {
      console.error('Erro ao buscar empréstimos quitados:', error)
      alert('Erro ao buscar empréstimos quitados: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  const handleStopQueue = async () => {
    if (!window.confirm('Interromper o envio de mensagens? As mensagens na fila serão canceladas.')) return
    try {
      await axios.post(`${API_URL}/api/queue/stop`)
      fetchStats()
    } catch (err) {
      console.error('Erro ao interromper:', err)
      alert('Erro ao interromper: ' + (err.response?.data?.error || err.message))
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

  const handleSelectLoan = (loanId) => {
    setSelectedLoans(prev =>
      prev.includes(loanId)
        ? prev.filter(id => id !== loanId)
        : [...prev, loanId]
    )
  }

  const handleSelectAll = () => {
    if (selectedLoans.length === paidLoans.length) {
      setSelectedLoans([])
    } else {
      setSelectedLoans(paidLoans.map(loan => loan.id))
    }
  }

  const handleSendMessages = async () => {
    if (selectedLoans.length === 0) {
      alert('Selecione pelo menos um cliente para enviar a mensagem de remarketing.')
      return
    }
    if (!whatsappStatus) {
      alert('WhatsApp não está conectado. Por favor, inicialize primeiro.')
      return
    }

    try {
      const loansToSend = paidLoans.filter(loan => selectedLoans.includes(loan.id))
      const response = await axios.post(`${API_URL}/api/queue/add`, {
        loans: loansToSend,
        companyKey: selectedCompany,
        delayMinutes: 7,
        messageType: 'remarketing'
      })

      if (response.data.success) {
        alert(response.data.message)
        setSelectedLoans([])
        fetchStats()
      }
    } catch (error) {
      console.error('Erro ao adicionar à fila:', error)
      alert('Erro ao adicionar à fila: ' + error.message)
    }
  }

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A'
    const date = new Date(dateString + 'T00:00:00')
    return date.toLocaleDateString('pt-BR')
  }

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value || 0)
  }

  return (
    <div className="space-y-6">
      {/* Info */}
      <div className="glass rounded-2xl p-4">
        <p className="text-white/90 text-sm">
          📢 Envie a mensagem de crédito especial para clientes que já quitaram empréstimos. 
          Selecione os clientes e clique em Enviar.
        </p>
      </div>

      {/* Company + Actions */}
      <div className="glass rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <CompanySelector
            selectedCompany={selectedCompany}
            onSelect={setSelectedCompany}
          />
          <div className="flex gap-3">
            <button
              onClick={fetchPaidLoans}
              disabled={loading}
              className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg flex items-center gap-2 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Atualizar
            </button>
            <button
              onClick={handleSendMessages}
              disabled={selectedLoans.length === 0 || !whatsappStatus}
              className="px-6 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg flex items-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Send className="w-4 h-4" />
              Enviar Remarketing ({selectedLoans.length})
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Paid Loans List */}
        <div className="lg:col-span-2">
          <div className="glass rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-white">Clientes Quitados</h2>
              {paidLoans.length > 0 && (
                <button
                  onClick={handleSelectAll}
                  className="text-white/80 hover:text-white text-sm flex items-center gap-2"
                >
                  {selectedLoans.length === paidLoans.length ? (
                    <> <CheckCircle2 className="w-4 h-4" /> Desmarcar Todos </>
                  ) : (
                    <> <Circle className="w-4 h-4" /> Selecionar Todos </>
                  )}
                </button>
              )}
            </div>

            {loading ? (
              <div className="py-12 text-center text-white">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto"></div>
                <p className="mt-4">Carregando clientes quitados...</p>
              </div>
            ) : paidLoans.length === 0 ? (
              <div className="py-12 text-center text-white">
                <p>Nenhum empréstimo quitado encontrado</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[500px] overflow-y-auto">
                {paidLoans.map((loan) => {
                  const isSelected = selectedLoans.includes(loan.id)
                  const client = loan.clients || {}
                  return (
                    <div
                      key={loan.id}
                      onClick={() => handleSelectLoan(loan.id)}
                      className={`p-4 rounded-lg cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-emerald-500/30 border-2 border-emerald-400'
                          : 'bg-white/10 border-2 border-transparent hover:bg-white/20'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        {isSelected ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />
                        ) : (
                          <Circle className="w-5 h-5 text-white/50 flex-shrink-0" />
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-semibold text-white">{client.name || 'Cliente'}</h3>
                            <span className="px-2 py-0.5 bg-emerald-500/50 text-emerald-200 text-xs rounded">
                              Quitado
                            </span>
                          </div>
                          <p className="text-sm text-white/80 mt-1">Tel: {client.phone || 'N/A'}</p>
                          {(loan.paid_date || loan.total_paid || loan.total_with_interest) && (
                            <p className="text-xs text-white/60 mt-1">
                              {loan.paid_date && `Quitado em ${formatDate(loan.paid_date)}`}
                              {(loan.total_paid || loan.total_with_interest) && (
                                <> • {formatCurrency(loan.total_paid || loan.total_with_interest)}</>
                              )}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <QueueStatus stats={stats} onStop={handleStopQueue} />
          <MessageLog messages={messageLog} />
        </div>
      </div>
    </div>
  )
}

export default RemarketingTab
