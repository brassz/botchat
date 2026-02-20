import { CheckCircle, XCircle, Clock } from 'lucide-react'

const MessageLog = ({ messages }) => {
  const formatTime = (timestamp) => {
    const date = new Date(timestamp)
    return date.toLocaleTimeString('pt-BR', { 
      hour: '2-digit', 
      minute: '2-digit',
      second: '2-digit'
    })
  }

  const getIcon = (type) => {
    switch (type) {
      case 'sent':
        return <CheckCircle className="w-4 h-4 text-green-400" />
      case 'failed':
        return <XCircle className="w-4 h-4 text-red-400" />
      case 'processing':
        return <Clock className="w-4 h-4 text-yellow-400 animate-spin" />
      default:
        return null
    }
  }

  const getStatusText = (type) => {
    switch (type) {
      case 'sent':
        return 'Enviada'
      case 'failed':
        return 'Falhou'
      case 'processing':
        return 'Processando'
      default:
        return ''
    }
  }

  return (
    <div className="glass rounded-2xl p-6">
      <h3 className="text-lg font-bold text-white mb-4">Log de Mensagens</h3>
      
      <div className="space-y-2 max-h-[300px] overflow-y-auto">
        {messages.length === 0 ? (
          <p className="text-white/60 text-sm text-center py-4">
            Nenhuma mensagem enviada ainda
          </p>
        ) : (
          messages.slice(0, 20).map((message) => (
            <div
              key={message.id}
              className="p-3 bg-white/5 rounded-lg border border-white/10"
            >
              <div className="flex items-center gap-2 mb-1">
                {getIcon(message.type)}
                <span className="text-white font-semibold text-sm">
                  {message.clientName}
                </span>
                <span className="text-white/60 text-xs ml-auto">
                  {formatTime(message.timestamp)}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-white/80 text-xs">
                  {getStatusText(message.type)}
                </span>
                {message.error && (
                  <span className="text-red-400 text-xs">
                    - {message.error}
                  </span>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

export default MessageLog

