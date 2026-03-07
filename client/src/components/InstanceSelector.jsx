import { useState, useEffect } from 'react'
import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL || (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3002')

// Fallback caso a API falhe (mesmo config do server/config/instances.js)
const FALLBACK_INSTANCES = [
  { id: 'omnibot2', name: 'OmniBot 2' },
  { id: 'vinicius', name: 'Vinicius' },
  { id: 'douglas', name: 'Douglas' }
]

const InstanceSelector = ({ selectedInstance, onSelect }) => {
  const [instances, setInstances] = useState(FALLBACK_INSTANCES)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    fetchInstances()
  }, [])

  const fetchInstances = async () => {
    try {
      setError(false)
      const r = await axios.get(`${API_URL}/api/instances`)
      if (r.data?.success && r.data.instances?.length) {
        setInstances(r.data.instances)
        if (r.data.current?.id && !selectedInstance) {
          onSelect?.(r.data.current.id)
        }
      }
    } catch (err) {
      console.error('Erro ao buscar instâncias:', err)
      setError(true)
      if (!selectedInstance) onSelect?.(FALLBACK_INSTANCES[0].id)
    } finally {
      setLoading(false)
    }
  }

  const handleChange = async (instanceId) => {
    try {
      const r = await axios.post(`${API_URL}/api/instances/select`, { instanceId })
      if (r.data.success) {
        onSelect?.(instanceId)
      }
    } catch (err) {
      console.error('Erro ao selecionar instância:', err)
      alert('Erro ao trocar instância: ' + (err.response?.data?.error || err.message))
    }
  }

  return (
    <div className="flex items-center gap-4 flex-shrink-0">
      <label className="text-white font-semibold whitespace-nowrap">Instância WhatsApp:</label>
      <select
        value={selectedInstance || instances[0]?.id}
        onChange={(e) => handleChange(e.target.value)}
        disabled={loading}
        className="px-4 py-2 bg-gray-800/90 text-white rounded-lg border border-white/40 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60 disabled:cursor-not-allowed min-w-[140px]"
      >
        {instances.map((inst) => (
          <option key={inst.id} value={inst.id} className="bg-gray-800 text-white">
            {inst.name}
          </option>
        ))}
      </select>
      {error && (
        <span className="text-amber-400 text-sm" title="Usando lista local - verifique se o servidor está rodando">
          (offline)
        </span>
      )}
    </div>
  )
}

export default InstanceSelector
