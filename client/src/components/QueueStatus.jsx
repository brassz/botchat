import { Clock, Play, Pause, Square } from 'lucide-react'

const QueueStatus = ({ stats, onStop }) => {
  const canStop = stats?.processing || (stats?.queueLength || 0) > 0

  return (
    <div className="glass rounded-2xl p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-bold text-white flex items-center gap-2">
        {stats?.processing ? (
          <>
            <Play className="w-5 h-5 text-green-400 animate-pulse" />
            Processando
          </>
        ) : (
          <>
            <Pause className="w-5 h-5 text-yellow-400" />
            Em Espera
          </>
        )}
        </h3>
        {canStop && onStop && (
          <button
            onClick={onStop}
            className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg flex items-center gap-2 transition-colors text-sm"
          >
            <Square className="w-4 h-4" />
            Interromper
          </button>
        )}
      </div>
      
      <div className="space-y-3">
        <div className="flex justify-between items-center">
          <span className="text-white/80">Na Fila:</span>
          <span className="text-white font-bold">{stats.queueLength || 0}</span>
        </div>
        
        <div className="flex justify-between items-center">
          <span className="text-white/80">Enviadas:</span>
          <span className="text-green-400 font-bold">{stats.sent || 0}</span>
        </div>
        
        <div className="flex justify-between items-center">
          <span className="text-white/80">Falhas:</span>
          <span className="text-red-400 font-bold">{stats.failed || 0}</span>
        </div>
        
        <div className="flex justify-between items-center">
          <span className="text-white/80">Total:</span>
          <span className="text-white font-bold">{stats.total || 0}</span>
        </div>

        {stats?.currentProcessing && (
          <div className="mt-4 p-3 bg-blue-500/20 rounded-lg border border-blue-400/30">
            <p className="text-white/80 text-sm mb-1">Processando:</p>
            <p className="text-white font-semibold">
              {stats.currentProcessing.loan?.clients?.name || 'Cliente'}
            </p>
            <p className="text-white/60 text-xs mt-1">
              Delay: {stats.currentProcessing.delayMinutes} minutos
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

export default QueueStatus

