import { useState, useEffect } from 'react'
import { io } from 'socket.io-client'
import axios from 'axios'
import Dashboard from './components/Dashboard'
import AnimatedBackground from './components/AnimatedBackground'
import './App.css'

const API_URL = import.meta.env.VITE_API_URL || (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3002')

function App() {
  const [socket, setSocket] = useState(null)
  const [whatsappStatus, setWhatsappStatus] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Conectar ao Socket.IO
    const newSocket = io(API_URL)
    setSocket(newSocket)

    // Verificar status do WhatsApp
    checkWhatsappStatus()

    // Polling: re-verificar status a cada 10s (detecta quando desconecta no celular)
    const interval = setInterval(checkWhatsappStatus, 10000)
    return () => {
      clearInterval(interval)
      newSocket.close()
    }
  }, [])

  const checkWhatsappStatus = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/whatsapp/status`)
      const connected = response.data.connected
      setWhatsappStatus(connected)
    } catch (error) {
      console.error('Erro ao verificar status do WhatsApp:', error)
      setWhatsappStatus(false)
    } finally {
      setIsLoading(false)
    }
  }

  const initializeWhatsApp = async () => {
    try {
      setIsLoading(true)
      const response = await axios.post(`${API_URL}/api/whatsapp/init`, {}, {
        timeout: 90000
      })
      if (response.data.success) {
        setWhatsappStatus(response.data.connected)
        // Verificar status novamente após alguns segundos
        setTimeout(checkWhatsappStatus, 5000)
      }
    } catch (error) {
      console.error('Erro ao inicializar WhatsApp:', error)
      const errorMessage = error.response?.data?.error || error.message || 'Erro desconhecido'
      alert('Erro ao inicializar WhatsApp:\n\n' + errorMessage + '\n\nVerifique os logs do servidor para mais detalhes.')
    } finally {
      setIsLoading(false)
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center animated-bg">
        <div className="text-white text-2xl font-bold">Carregando...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen relative overflow-hidden">
      <AnimatedBackground />
      <div className="relative z-10">
        {!whatsappStatus && (
          <div className="bg-red-500 text-white p-4 text-center">
            <span className="font-bold">⚠️ WhatsApp não está conectado. </span>
            <button
              onClick={initializeWhatsApp}
              className="ml-2 underline hover:no-underline"
            >
              Clique aqui para inicializar
            </button>
          </div>
        )}
        <Dashboard
          socket={socket}
          whatsappStatus={whatsappStatus}
          onInstanceChange={checkWhatsappStatus}
        />
      </div>
    </div>
  )
}

export default App

