import { useState, useEffect } from 'react'
import axios from 'axios'
import { 
  Send, 
  RefreshCw, 
  CheckCircle, 
  XCircle, 
  Clock, 
  TrendingUp,
  Users,
  DollarSign,
  AlertCircle
} from 'lucide-react'
import CompanySelector from './CompanySelector'
import InstanceSelector from './InstanceSelector'
import LoanList from './LoanList'
import StatsCards from './StatsCards'
import MessageChart from './MessageChart'
import QueueStatus from './QueueStatus'
import MessageLog from './MessageLog'
import QRCodeTab from './QRCodeTab'
import AutoSendTab from './AutoSendTab'
import RemarketingTab from './RemarketingTab'
import RemindersTab from './RemindersTab'

const API_URL = import.meta.env.VITE_API_URL || (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3002')

const Dashboard = ({ socket, whatsappStatus, onInstanceChange }) => {
  const [selectedCompany, setSelectedCompany] = useState('franca')
  const [loans, setLoans] = useState([])
  const [filteredLoans, setFilteredLoans] = useState([])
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
  const [filter, setFilter] = useState('all') // all, overdue, dueToday, installments
  const [activeTab, setActiveTab] = useState('cobranca') // cobranca, qrcode, autosend, remarketing, lembretes
  const [selectedInstance, setSelectedInstance] = useState(null)

  useEffect(() => {
    if (socket) {
      socket.on('queue-event', (event) => {
        if (event.type === 'stopped') {
          setStats(event.stats)
        } else if (event.type === 'processing') {
          setMessageLog(prev => [{
            id: Date.now(),
            type: 'processing',
            clientName: event.item.loan.clients.name,
            timestamp: new Date().toISOString()
          }, ...prev])
        } else if (event.type === 'sent') {
          setMessageLog(prev => [{
            id: Date.now(),
            type: 'sent',
            clientName: event.item.loan.clients.name,
            timestamp: new Date().toISOString()
          }, ...prev])
        } else if (event.type === 'failed') {
          setMessageLog(prev => [{
            id: Date.now(),
            type: 'failed',
            clientName: event.item.loan.clients.name,
            error: event.item.error,
            timestamp: new Date().toISOString()
          }, ...prev])
        }
        setStats(event.stats)
      })

      socket.on('stats', (newStats) => {
        setStats(newStats || {})
      })
    }

    return () => {
      if (socket) {
        socket.off('queue-event')
        socket.off('stats')
      }
    }
  }, [socket])

  useEffect(() => {
    fetchLoans()
    fetchStats()

    const interval = setInterval(fetchStats, 5000)
    return () => clearInterval(interval)
  }, [selectedCompany])

  useEffect(() => {
    filterLoans()
  }, [loans, filter])

  const fetchLoans = async () => {
    try {
      setLoading(true)
      const response = await axios.get(`${API_URL}/api/loans/all`, {
        params: { company: selectedCompany }
      })
      if (response.data.success) {
        setLoans(response.data.data)
      }
    } catch (error) {
      console.error('Erro ao buscar empréstimos:', error)
      alert('Erro ao buscar empréstimos: ' + error.message)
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

  const filterLoans = () => {
    let filtered = loans

    if (filter === 'overdue') {
      // Empréstimos vencidos (data de vencimento passada)
      filtered = loans.filter(loan => {
        const dueDate = new Date(loan.due_date)
        const today = new Date()
        today.setHours(0, 0, 0, 0)
        return dueDate < today
      })
    } else if (filter === 'dueToday') {
      // Empréstimos que vencem hoje (due_date = hoje)
      // Usar comparação de strings de data para evitar problemas de fuso horário
      const today = new Date()
      const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
      
      filtered = loans.filter(loan => {
        const dueDateStr = (loan.due_date || loan.first_due_date || '').split('T')[0] // Pegar apenas YYYY-MM-DD
        return dueDateStr === todayStr
      })
      
      console.log(`🔍 Filtro "Vencem Hoje": hoje=${todayStr}, encontrados=${filtered.length}`)
    } else if (filter === 'installments') {
      // Parcelamentos (da tabela installments)
      filtered = loans.filter(loan => loan.isInstallment === true)
    }
    // Se filter === 'all', mostra todos (overdue + due_today + installments)

    setFilteredLoans(filtered)
  }

  const handleSelectLoan = (loanId) => {
    setSelectedLoans(prev => {
      if (prev.includes(loanId)) {
        return prev.filter(id => id !== loanId)
      } else {
        return [...prev, loanId]
      }
    })
  }

  const handleSelectAll = () => {
    if (selectedLoans.length === filteredLoans.length) {
      setSelectedLoans([])
    } else {
      setSelectedLoans(filteredLoans.map(loan => loan.id))
    }
  }

  const handleSendMessages = async () => {
    if (selectedLoans.length === 0) {
      alert('Selecione pelo menos um empréstimo para enviar')
      return
    }

    if (!whatsappStatus) {
      alert('WhatsApp não está conectado. Por favor, inicialize primeiro.')
      return
    }

    try {
      const loansToSend = filteredLoans.filter(loan => selectedLoans.includes(loan.id))
      
      const response = await axios.post(`${API_URL}/api/queue/add`, {
        loans: loansToSend,
        companyKey: selectedCompany,
        delayMinutes: 7
      })

      if (response.data.success) {
        alert(`${response.data.message}`)
        setSelectedLoans([])
        fetchStats()
      }
    } catch (error) {
      console.error('Erro ao adicionar à fila:', error)
      alert('Erro ao adicionar à fila: ' + error.message)
    }
  }

  const handleWhatsappStatusChange = (status) => {
    // Este callback será usado pelo QRCodeTab para atualizar o status
    // O status já é gerenciado pelo App.jsx, então não precisamos fazer nada aqui
  }

  return (
    <div className="min-h-screen p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">
            🤖 OmniBot - Painel de Cobrança
          </h1>
          <p className="text-white/80">
            Sistema automatizado de envio de mensagens via WhatsApp
          </p>
        </div>

        {/* Tabs */}
        <div className="glass rounded-2xl p-2 mb-6">
          <div className="flex gap-2">
            <button
              onClick={() => setActiveTab('cobranca')}
              className={`flex-1 px-6 py-3 rounded-lg font-semibold transition-colors ${
                activeTab === 'cobranca'
                  ? 'bg-blue-500 text-white'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              💰 Cobrança
            </button>
            <button
              onClick={() => setActiveTab('qrcode')}
              className={`flex-1 px-6 py-3 rounded-lg font-semibold transition-colors ${
                activeTab === 'qrcode'
                  ? 'bg-blue-500 text-white'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              📱 QRCODE
            </button>
            <button
              onClick={() => setActiveTab('autosend')}
              className={`flex-1 px-6 py-3 rounded-lg font-semibold transition-colors ${
                activeTab === 'autosend'
                  ? 'bg-blue-500 text-white'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              📅 Envios Automáticos
            </button>
            <button
              onClick={() => setActiveTab('remarketing')}
              className={`flex-1 px-6 py-3 rounded-lg font-semibold transition-colors ${
                activeTab === 'remarketing'
                  ? 'bg-blue-500 text-white'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              🎯 Remarketing
            </button>
            <button
              onClick={() => setActiveTab('lembretes')}
              className={`flex-1 px-6 py-3 rounded-lg font-semibold transition-colors ${
                activeTab === 'lembretes'
                  ? 'bg-blue-500 text-white'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              🔔 Lembretes
            </button>
          </div>
        </div>

        {/* Tab Content */}
        {activeTab === 'qrcode' ? (
          <QRCodeTab
            whatsappStatus={whatsappStatus}
            onStatusChange={handleWhatsappStatusChange}
            selectedInstance={selectedInstance}
            onSelectInstance={(id) => {
              setSelectedInstance(id)
              onInstanceChange?.()
            }}
          />
        ) : activeTab === 'autosend' ? (
          <AutoSendTab 
            selectedCompany={selectedCompany}
          />
        ) : activeTab === 'remarketing' ? (
          <RemarketingTab
            socket={socket}
            whatsappStatus={whatsappStatus}
          />
        ) : activeTab === 'lembretes' ? (
          <RemindersTab
            socket={socket}
            whatsappStatus={whatsappStatus}
            selectedCompany={selectedCompany}
            selectedInstance={selectedInstance}
            onSelectCompany={setSelectedCompany}
            onSelectInstance={(id) => {
              setSelectedInstance(id)
              onInstanceChange?.()
            }}
          />
        ) : (
          <>
            {/* Stats Cards */}
            <StatsCards stats={stats} loans={loans} />

        {/* Company Selector and Actions */}
        <div className="glass rounded-2xl p-6 mb-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-6">
              <CompanySelector
                selectedCompany={selectedCompany}
                onSelect={setSelectedCompany}
              />
              <InstanceSelector
                selectedInstance={selectedInstance}
                onSelect={(id) => {
                  setSelectedInstance(id)
                  onInstanceChange?.()
                }}
              />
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
                onClick={handleSendMessages}
                disabled={selectedLoans.length === 0 || !whatsappStatus}
                className="px-6 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg flex items-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Send className="w-4 h-4" />
                Enviar ({selectedLoans.length})
              </button>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="glass rounded-2xl p-4 mb-6">
          <div className="flex gap-2 flex-wrap">
            <button
              onClick={() => setFilter('all')}
              className={`px-4 py-2 rounded-lg transition-colors ${
                filter === 'all'
                  ? 'bg-blue-500 text-white'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              Todos ({loans.length})
            </button>
            <button
              onClick={() => setFilter('overdue')}
              className={`px-4 py-2 rounded-lg transition-colors ${
                filter === 'overdue'
                  ? 'bg-red-500 text-white'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              Vencidos
            </button>
            <button
              onClick={() => setFilter('dueToday')}
              className={`px-4 py-2 rounded-lg transition-colors ${
                filter === 'dueToday'
                  ? 'bg-yellow-500 text-white'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              Vencem Hoje ({(() => {
                const today = new Date()
                const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
                return loans.filter(l => {
                  const dueDateStr = (l.due_date || l.first_due_date || '').split('T')[0]
                  return dueDateStr === todayStr
                }).length
              })()})
            </button>
            <button
              onClick={() => setFilter('installments')}
              className={`px-4 py-2 rounded-lg transition-colors ${
                filter === 'installments'
                  ? 'bg-purple-500 text-white'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              Parcelamentos
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Loan List */}
          <div className="lg:col-span-2">
            <LoanList
              loans={filteredLoans}
              selectedLoans={selectedLoans}
              onSelectLoan={handleSelectLoan}
              onSelectAll={handleSelectAll}
              loading={loading}
            />
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            <QueueStatus stats={stats} onStop={handleStopQueue} />
            <MessageChart stats={stats} />
            <MessageLog messages={messageLog} />
          </div>
        </div>
          </>
        )}
      </div>
    </div>
  )
}

export default Dashboard

