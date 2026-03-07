import { useEffect, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { RefreshCw, X } from 'lucide-react'
import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL || (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3002')

const QRCodeDisplay = ({ onConnected, onClose }) => {
  const [qrCode, setQrCode] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchQRCode = async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await axios.get(`${API_URL}/api/whatsapp/qrcode`)
      
      if (response.data.connected) {
        // Se já está conectado, fechar o modal
        if (onConnected) {
          onConnected()
        }
        return
      }
      
      if (response.data.qr) {
        setQrCode(response.data.qr)
      } else {
        setQrCode(null)
        // Se não tem QR Code ainda, aguardar um pouco e tentar novamente
        setTimeout(fetchQRCode, 2000)
      }
    } catch (err) {
      console.error('Erro ao buscar QR Code:', err)
      setError('Erro ao buscar QR Code. Tente novamente.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchQRCode()
    
    // Polling para verificar se conectou ou se novo QR Code foi gerado
    const interval = setInterval(() => {
      fetchQRCode()
    }, 2000) // Verificar a cada 2 segundos
    
    return () => clearInterval(interval)
  }, [onConnected])

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl p-8 max-w-md w-full mx-4 relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-500 hover:text-gray-700"
        >
          <X className="w-6 h-6" />
        </button>
        
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">
            Escaneie o QR Code
          </h2>
          <p className="text-gray-600 mb-6">
            Abra o WhatsApp no seu celular e escaneie este código:
          </p>
          
          {loading && !qrCode && (
            <div className="flex flex-col items-center justify-center py-12">
              <RefreshCw className="w-12 h-12 text-blue-500 animate-spin mb-4" />
              <p className="text-gray-600">Aguardando QR Code...</p>
            </div>
          )}
          
          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
              {error}
            </div>
          )}
          
          {qrCode && (
            <div className="flex flex-col items-center">
              <div className="bg-white p-4 rounded-lg border-2 border-gray-200 mb-4">
                <QRCodeSVG 
                  value={qrCode} 
                  size={256}
                  level="H"
                  includeMargin={true}
                />
              </div>
              <p className="text-sm text-gray-500 mb-4">
                O QR Code será atualizado automaticamente quando necessário
              </p>
              <button
                onClick={fetchQRCode}
                className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg flex items-center gap-2 transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
                Atualizar QR Code
              </button>
            </div>
          )}
          
          {!loading && !qrCode && !error && (
            <div className="py-8">
              <p className="text-gray-600">
                Aguardando geração do QR Code...
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default QRCodeDisplay

