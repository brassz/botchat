import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'

const MessageChart = ({ stats }) => {
  // Dados simulados para o gráfico (você pode melhorar isso com dados reais)
  const data = [
    { name: '00:00', enviadas: 0, falhas: 0 },
    { name: '04:00', enviadas: 2, falhas: 0 },
    { name: '08:00', enviadas: 5, falhas: 1 },
    { name: '12:00', enviadas: 8, falhas: 1 },
    { name: '16:00', enviadas: 12, falhas: 2 },
    { name: '20:00', enviadas: stats.sent || 0, falhas: stats.failed || 0 }
  ]

  return (
    <div className="glass rounded-2xl p-6">
      <h3 className="text-lg font-bold text-white mb-4">Gráfico de Envios</h3>
      <ResponsiveContainer width="100%" height={200}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
          <XAxis 
            dataKey="name" 
            stroke="rgba(255,255,255,0.6)"
            style={{ fontSize: '12px' }}
          />
          <YAxis 
            stroke="rgba(255,255,255,0.6)"
            style={{ fontSize: '12px' }}
          />
          <Tooltip 
            contentStyle={{ 
              backgroundColor: 'rgba(0,0,0,0.8)', 
              border: '1px solid rgba(255,255,255,0.2)',
              borderRadius: '8px'
            }}
          />
          <Legend 
            wrapperStyle={{ color: 'white', fontSize: '12px' }}
          />
          <Line 
            type="monotone" 
            dataKey="enviadas" 
            stroke="#10b981" 
            strokeWidth={2}
            name="Enviadas"
          />
          <Line 
            type="monotone" 
            dataKey="falhas" 
            stroke="#ef4444" 
            strokeWidth={2}
            name="Falhas"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

export default MessageChart

