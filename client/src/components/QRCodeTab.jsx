import { useEffect, useState } from 'react'
import { RefreshCw, CheckCircle, AlertCircle, LogOut } from 'lucide-react'
import axios from 'axios'
import InstanceSelector from './InstanceSelector'

const API_URL = import.meta.env.VITE_API_URL || (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3002')

const QRCodeTab = ({ whatsappStatus, onStatusChange, selectedInstance, onSelectInstance }) => {
  const [qrCode, setQrCode] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [connected, setConnected] = useState(whatsappStatus)

  const fetchQRCode = async (silent = false) => {
    try {
      if (!silent) setLoading(true)
      setError(null)
      const response = await axios.get(`${API_URL}/api/whatsapp/qrcode`)
      
      if (response.data.connected) {
        setConnected(true)
        setQrCode(null)
        if (onStatusChange) {
          onStatusChange(true)
        }
        return
      }
      
      setConnected(false)
      if (onStatusChange) {
        onStatusChange(false)
      }
      
      if (response.data.qr) {
        setQrCode(response.data.qr)
      } else {
        setQrCode(null)
      }
    } catch (err) {
      console.error('Erro ao buscar QR Code:', err)
      setError('Erro ao buscar QR Code. Tente novamente.')
      setQrCode(null)
    } finally {
      if (!silent) setLoading(false)
    }
  }

  const initializeWhatsApp = async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await axios.post(`${API_URL}/api/whatsapp/init`, {}, {
        timeout: 90000
      })
      
      if (response.data.success) {
        // Buscar QR imediatamente e depois a cada 2s via polling
        fetchQRCode(true)
      }
    } catch (err) {
      console.error('Erro ao inicializar WhatsApp:', err)
      setError('Erro ao inicializar WhatsApp: ' + (err.response?.data?.error || err.message))
    } finally {
      setLoading(false)
    }
  }

  const disconnectWhatsApp = async () => {
    if (!window.confirm('Tem certeza que deseja desconectar o WhatsApp? Será necessário escanear o QR Code novamente.')) {
      return
    }

    try {
      setLoading(true)
      setError(null)
      setConnected(false)
      setQrCode(null)
      if (onStatusChange) {
        onStatusChange(false)
      }
      
      // Desconectar a instância selecionada
      const response = await axios.post(`${API_URL}/api/whatsapp/disconnect`, {
        instanceId: selectedInstance
      }, {
        timeout: 10000
      })
      
      if (response.data.success) {
        // Aguardar um pouco e reinicializar para gerar novo QR Code
        setTimeout(async () => {
          try {
            // Inicializar WhatsApp (forçar reconexão)
            const initResponse = await axios.post(`${API_URL}/api/whatsapp/init`, {
              forceReconnect: true
            }, {
              timeout: 90000
            })
            
            if (initResponse.data.success) {
              // Aguardar e buscar QR Code repetidamente até aparecer
              let attempts = 0
              const maxAttempts = 30 // 30 tentativas = 60 segundos
              
              const checkQRCode = setInterval(async () => {
                attempts++
                try {
                  const qrResponse = await axios.get(`${API_URL}/api/whatsapp/qrcode`)
                  
                  if (qrResponse.data.qr) {
                    setQrCode(qrResponse.data.qr)
                    setLoading(false)
                    clearInterval(checkQRCode)
                  } else if (qrResponse.data.connected) {
                    setConnected(true)
                    if (onStatusChange) {
                      onStatusChange(true)
                    }
                    setLoading(false)
                    clearInterval(checkQRCode)
                  } else if (attempts >= maxAttempts) {
                    setError('QR Code não foi gerado. Tente reinicializar manualmente.')
                    setLoading(false)
                    clearInterval(checkQRCode)
                  }
                } catch (err) {
                  console.error('Erro ao buscar QR Code:', err)
                  if (attempts >= maxAttempts) {
                    setError('Erro ao buscar QR Code. Tente reinicializar manualmente.')
                    setLoading(false)
                    clearInterval(checkQRCode)
                  }
                }
              }, 2000) // Verificar a cada 2 segundos
            } else {
              setError('Erro ao reinicializar WhatsApp')
              setLoading(false)
            }
          } catch (err) {
            console.error('Erro ao reinicializar WhatsApp:', err)
            setError('Erro ao reinicializar WhatsApp: ' + (err.response?.data?.error || err.message))
            setLoading(false)
          }
        }, 1500)
      } else {
        setError('Erro ao desconectar WhatsApp')
        setLoading(false)
      }
    } catch (err) {
      console.error('Erro ao desconectar WhatsApp:', err)
      setError('Erro ao desconectar WhatsApp: ' + (err.response?.data?.error || err.message))
      setLoading(false)
    }
  }

  useEffect(() => {
    if (whatsappStatus) {
      setConnected(true)
      setQrCode(null)
      return
    }

    setConnected(false)
    // Ao abrir a aba sem conexão: inicializar (cria instância) e buscar QR
    const initAndFetch = async () => {
      try {
        setLoading(true)
        await axios.post(`${API_URL}/api/whatsapp/init`, {}, { timeout: 90000 })
      } catch (e) {
        setError(e.response?.data?.error || e.message || 'Erro ao inicializar')
      }
      setLoading(false)
      fetchQRCode(true)
    }
    initAndFetch()

    // Polling: buscar QR/status a cada 2s até conectar ou exibir QR
    const interval = setInterval(() => {
      fetchQRCode(true)
    }, 2000)
    
    return () => clearInterval(interval)
  }, [whatsappStatus])

  return (
    <div className="glass rounded-2xl p-8">
      <div className="text-center">
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-6">
          <h2 className="text-2xl font-bold text-white">
            📱 Conexão WhatsApp
          </h2>
          {onSelectInstance && (
            <InstanceSelector
              selectedInstance={selectedInstance}
              onSelect={onSelectInstance}
            />
          )}
        </div>

        {connected ? (
          <div className="flex flex-col items-center">
            <div className="bg-green-500/20 border-2 border-green-500 rounded-full p-4 mb-4">
              <CheckCircle className="w-16 h-16 text-green-400" />
            </div>
            <p className="text-green-400 text-xl font-semibold mb-2">
              ✅ WhatsApp Conectado!
            </p>
            <p className="text-white/60 text-sm mb-6">
              O sistema está pronto para enviar mensagens
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={disconnectWhatsApp}
                disabled={loading}
                className="px-6 py-3 bg-red-500 hover:bg-red-600 text-white rounded-lg flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
              >
                <LogOut className="w-5 h-5" />
                {loading ? 'Desconectando...' : 'Desconectar WhatsApp'}
              </button>
            </div>
          </div>
        ) : (
          <>
            {loading && !qrCode && (
              <div className="flex flex-col items-center justify-center py-12">
                <RefreshCw className="w-12 h-12 text-blue-400 animate-spin mb-4" />
                <p className="text-white/80">Aguardando QR Code...</p>
              </div>
            )}

            {error && (
              <div className="bg-red-500/20 border border-red-500 text-red-300 px-4 py-3 rounded-lg mb-6">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-5 h-5" />
                  <span>{error}</span>
                </div>
              </div>
            )}

            {qrCode && (
              <div className="flex flex-col items-center">
                <div className="bg-white p-6 rounded-xl border-2 border-white/30 mb-6 shadow-2xl">
                  <img 
                    src={`data:image/png;base64,${qrCode}`}
                    alt="QR Code WhatsApp"
                    className="w-80 h-80"
                  />
                </div>
                <div className="space-y-4 max-w-md">
                  <p className="text-white/90 text-lg font-semibold">
                    Escaneie este QR Code com seu WhatsApp
                  </p>
                  <ol className="text-white/70 text-sm space-y-2 text-left list-decimal list-inside">
                    <li>Abra o WhatsApp no seu celular</li>
                    <li>Vá em <strong>Configurações</strong> → <strong>Aparelhos conectados</strong></li>
                    <li>Toque em <strong>Conectar um aparelho</strong></li>
                    <li>Escaneie o código acima</li>
                  </ol>
                  <div className="flex gap-3 justify-center pt-4">
                    <button
                      onClick={fetchQRCode}
                      className="px-6 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg flex items-center gap-2 transition-colors"
                    >
                      <RefreshCw className="w-4 h-4" />
                      Atualizar QR Code
                    </button>
                    <button
                      onClick={initializeWhatsApp}
                      className="px-6 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg flex items-center gap-2 transition-colors"
                    >
                      <RefreshCw className="w-4 h-4" />
                      Reinicializar
                    </button>
                  </div>
                </div>
              </div>
            )}

            {!loading && !qrCode && !error && (
              <div className="py-12">
                <p className="text-white/80 mb-4">
                  Nenhum QR Code disponível no momento
                </p>
                <button
                  onClick={initializeWhatsApp}
                  className="px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg flex items-center gap-2 transition-colors mx-auto"
                >
                  <RefreshCw className="w-5 h-5" />
                  Inicializar WhatsApp
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

export default QRCodeTab

