const { create, Whatsapp } = require('@wppconnect-team/wppconnect');
const path = require('path');
const fs = require('fs');

let client = null;
let isInitialized = false;
let qrCode = null;
let connectionState = 'UNKNOWN'; // UNKNOWN, CONNECTING, CONNECTED, UNPAIRED, DISCONNECTED

/**
 * Inicializa o cliente WhatsApp (wpp-connect)
 */
async function initializeWhatsApp(sessionName = 'omnibot-session', forceReconnect = false) {
  try {
    // Se forceReconnect, resetar tudo primeiro
    if (forceReconnect) {
      console.log('🔄 Forçando reinicialização...');
      await closeConnection();
      client = null;
      isInitialized = false;
      qrCode = null;
      connectionState = 'UNKNOWN';
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    if (isInitialized && client && !forceReconnect) {
      console.log('📱 WhatsApp já está inicializado');
      return client;
    }

    // Se já está inicializando, aguardar
    if (connectionState === 'CONNECTING' && !forceReconnect) {
      console.log('📱 WhatsApp já está sendo inicializado, aguarde...');
      // Aguardar até 30 segundos
      for (let i = 0; i < 30; i++) {
        await new Promise(resolve => setTimeout(resolve, 1000));
        if (isInitialized && client) {
          return client;
        }
      }
      throw new Error('Timeout ao aguardar inicialização do WhatsApp');
    }

    const sessionPath = path.join(__dirname, '../../whatsapp-session');
    
    // Criar diretório se não existir
    if (!fs.existsSync(sessionPath)) {
      fs.mkdirSync(sessionPath, { recursive: true });
    }

    console.log('📱 Inicializando WhatsApp (wpp-connect)...');
    connectionState = 'CONNECTING';

    client = await create({
      session: sessionName,
      folderNameToken: sessionPath,
      disableWelcome: true,
      updatesLog: true, // Habilitar logs para debug
      autoClose: 60000,
      puppeteerOptions: {
        headless: true,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-accelerated-2d-canvas',
          '--no-first-run',
          '--disable-gpu',
          '--disable-extensions'
        ]
      },
      // Callback quando está pronto
      onReady: async () => {
        console.log('✅ Cliente wpp-connect está pronto!');
        // Verificar status após estar pronto
        setTimeout(async () => {
          try {
            if (client && typeof client.getConnectionState === 'function') {
              const state = await client.getConnectionState();
              console.log(`📱 Status após onReady: ${state}`);
              if (state === 'CONNECTED' || state === 'isLogged' || state === 'authenticated') {
                connectionState = 'CONNECTED';
                qrCode = null;
                console.log('✅ WhatsApp conectado!');
              }
            }
          } catch (err) {
            console.log('Verificando status...');
          }
        }, 3000);
      },
      // Callback para QR Code
      onQRCode: (base64Qr, asciiQR) => {
        // base64Qr contém o QR Code em base64 (formato de imagem)
        // Armazenar para enviar ao frontend via API
        qrCode = base64Qr;
        console.log('📱 QR Code gerado! (disponível no painel)');
        // Não imprimir no terminal, apenas armazenar para o painel
      },
      // Callback quando conectado
      onStatusChange: async (statusSession) => {
        console.log(`📱 Estado da conexão: ${statusSession}`);
        
        // Estados que indicam conexão estabelecida
        if (statusSession === 'isLogged' || 
            statusSession === 'chatsAvailable' || 
            statusSession === 'authenticated' ||
            statusSession === 'CONNECTED') {
          connectionState = 'CONNECTED';
          qrCode = null; // Limpar QR Code quando conectar
          console.log('✅ WhatsApp conectado com sucesso!');
        } 
        // Quando o QR Code é lido com sucesso - verificar conexão ativamente
        else if (statusSession === 'qrReadSuccess') {
          console.log('📱 QR Code lido com sucesso! Verificando conexão...');
          // Aguardar um pouco e verificar se conectou
          setTimeout(async () => {
            try {
              if (client && typeof client.getConnectionState === 'function') {
                const state = await client.getConnectionState();
                console.log(`📱 Status após QR lido: ${state}`);
                if (state === 'CONNECTED' || state === 'isLogged' || state === 'authenticated') {
                  connectionState = 'CONNECTED';
                  qrCode = null;
                  console.log('✅ WhatsApp conectado após leitura do QR Code!');
                } else {
                  // Se ainda não conectou, verificar novamente após mais tempo
                  setTimeout(async () => {
                    try {
                      if (client && typeof client.getConnectionState === 'function') {
                        const state2 = await client.getConnectionState();
                        console.log(`📱 Verificação tardia: ${state2}`);
                        if (state2 === 'CONNECTED' || state2 === 'isLogged' || state2 === 'authenticated') {
                          connectionState = 'CONNECTED';
                          qrCode = null;
                          console.log('✅ WhatsApp conectado! (verificação tardia)');
                        } else {
                          // Se ainda não conectou, manter em CONNECTING por enquanto
                          console.log('⏳ Aguardando confirmação final de conexão...');
                        }
                      }
                    } catch (err) {
                      console.log('Erro na verificação tardia:', err.message);
                    }
                  }, 5000);
                }
              }
            } catch (err) {
              console.log('Erro ao verificar status após QR lido:', err.message);
            }
          }, 2000);
        }
        // Estados que indicam que precisa escanear QR Code
        else if (statusSession === 'notLogged' || 
                 statusSession === 'qrReadError' ||
                 statusSession === 'qrReadFail') {
          connectionState = 'UNPAIRED';
          console.log('⚠️  WhatsApp não pareado. Escaneie o QR Code no painel.');
        } 
        // Estados de desconexão
        else if (statusSession === 'closeAll' || 
                 statusSession === 'desconnectedMobile' ||
                 statusSession === 'browserClose') {
          connectionState = 'DISCONNECTED';
          console.log('⚠️  WhatsApp desconectado.');
        }
      }
    });

    isInitialized = true;
    console.log('✅ WhatsApp inicializado com sucesso!');
    console.log('📱 Aguardando conexão... O QR Code aparecerá no painel.');
    
    return client;
  } catch (error) {
    console.error('❌ Erro ao inicializar WhatsApp:', error);
    isInitialized = false;
    client = null;
    connectionState = 'DISCONNECTED';
    
    // Melhorar mensagem de erro
    let errorMessage = error.message || 'Erro desconhecido';
    if (errorMessage.includes('QR') || errorMessage.includes('qr')) {
      errorMessage = 'QR Code expirado. Tente novamente.';
    } else if (errorMessage.includes('browser') || errorMessage.includes('puppeteer')) {
      errorMessage = 'Erro ao abrir o navegador. Verifique se o Chrome está instalado.';
    }
    
    throw new Error(errorMessage);
  }
}

/**
 * Envia mensagem via WhatsApp
 */
async function sendMessage(phoneNumber, message) {
  try {
    if (!client || !isInitialized) {
      await initializeWhatsApp();
    }

    // Verificar se está conectado antes de enviar
    const connected = await isConnected();
    if (!connected) {
      console.warn('⚠️  WhatsApp não está conectado. Tentando reconectar...');
      await initializeWhatsApp();
    }

    // Formatar número (remover caracteres especiais)
    const formattedNumber = formatPhoneNumber(phoneNumber);
    
    if (!formattedNumber) {
      throw new Error('Número de telefone inválido');
    }

    // Enviar mensagem usando wpp-connect
    const result = await client.sendText(formattedNumber, message);
    
    return {
      success: true,
      messageId: result.id || result.key?.id || Date.now().toString(),
      timestamp: new Date().toISOString()
    };
  } catch (error) {
    console.error('Erro ao enviar mensagem:', error);
    
    // Se foi desconectado, resetar o cliente
    if (error.message && (error.message.includes('disconnected') || error.message.includes('not authenticated') || error.message.includes('notLogged'))) {
      console.warn('⚠️  Cliente desconectado. Resetando...');
      client = null;
      isInitialized = false;
      connectionState = 'DISCONNECTED';
    }
    
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Formata número de telefone para o formato do WhatsApp
 */
function formatPhoneNumber(phone) {
  // Remover todos os caracteres não numéricos
  let cleaned = phone.replace(/\D/g, '');
  
  // Se começar com 0, remover
  if (cleaned.startsWith('0')) {
    cleaned = cleaned.substring(1);
  }
  
  // Se não começar com 55 (código do Brasil), adicionar
  if (!cleaned.startsWith('55')) {
    cleaned = '55' + cleaned;
  }
  
  // wpp-connect usa o formato com @c.us
  return cleaned + '@c.us';
}

/**
 * Verifica se o cliente está conectado
 */
async function isConnected() {
  try {
    if (!client || !isInitialized) {
      return false;
    }
    
    // Tentar verificar o status ativamente usando o cliente
    try {
      // Verificar se o cliente tem método para verificar status
      if (typeof client.getConnectionState === 'function') {
        const state = await client.getConnectionState();
        if (state === 'CONNECTED' || state === 'isLogged' || state === 'authenticated') {
          connectionState = 'CONNECTED';
          qrCode = null;
          return true;
        }
      }
      
      // Tentar verificar se está logado tentando uma operação simples
      if (typeof client.isLoggedIn === 'function') {
        const loggedIn = await client.isLoggedIn();
        if (loggedIn) {
          connectionState = 'CONNECTED';
          qrCode = null;
          return true;
        }
      }
    } catch (checkError) {
      // Se der erro ao verificar, usar o estado armazenado
      console.log('Verificação ativa não disponível, usando estado armazenado');
    }
    
    // Usar o estado armazenado do callback onStatusChange
    const connected = connectionState === 'CONNECTED';
    
    // Se está em CONNECTING há muito tempo, tentar verificar novamente
    if (connectionState === 'CONNECTING') {
      // Aguardar um pouco e verificar novamente
      await new Promise(resolve => setTimeout(resolve, 1000));
      // Tentar verificar novamente
      if (client && typeof client.getConnectionState === 'function') {
        try {
          const state = await client.getConnectionState();
          if (state === 'CONNECTED' || state === 'isLogged') {
            connectionState = 'CONNECTED';
            qrCode = null;
            return true;
          }
        } catch (err) {
          // Ignorar erro
        }
      }
    }
    
    if (!connected && connectionState !== 'UNKNOWN' && connectionState !== 'CONNECTING') {
      console.warn(`⚠️  Estado da conexão: ${connectionState}`);
    }
    
    return connected;
  } catch (error) {
    console.error('Erro ao verificar conexão:', error);
    // Se der erro, provavelmente está desconectado
    if (error.message && (error.message.includes('disconnected') || error.message.includes('not authenticated'))) {
      client = null;
      isInitialized = false;
      connectionState = 'DISCONNECTED';
    }
    return false;
  }
}

/**
 * Obtém o QR Code para autenticação
 */
async function getQRCode() {
  try {
    // Se está conectado, não precisa de QR Code
    if (connectionState === 'CONNECTED') {
      return null;
    }
    
    // Se já temos um QR Code em memória, retornar
    if (qrCode) {
      return qrCode;
    }
    
    // Se não está inicializado, inicializar
    if (!client || !isInitialized) {
      // Inicializar em background
      initializeWhatsApp().catch(err => {
        console.error('Erro ao inicializar para QR Code:', err);
      });
    }
    
    // Aguardar um pouco para o QR Code ser gerado
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    return qrCode;
  } catch (error) {
    console.error('Erro ao obter QR Code:', error);
    return null;
  }
}

/**
 * Fecha a conexão
 */
async function closeConnection() {
  try {
    if (client) {
      // Tentar usar logout se disponível
      try {
        if (typeof client.logout === 'function') {
          await client.logout();
          console.log('✅ Logout realizado');
        }
      } catch (logoutError) {
        console.log('⚠️  Logout não disponível, fechando conexão diretamente');
      }
      
      // Fechar o cliente
      try {
        if (typeof client.close === 'function') {
          await client.close();
        }
      } catch (closeError) {
        console.log('⚠️  Erro ao fechar cliente:', closeError.message);
      }
      
      client = null;
      isInitialized = false;
      qrCode = null;
      connectionState = 'DISCONNECTED';
      console.log('✅ Conexão WhatsApp fechada');
    }
  } catch (error) {
    console.error('Erro ao fechar conexão:', error);
    // Forçar reset mesmo se der erro
    client = null;
    isInitialized = false;
    qrCode = null;
    connectionState = 'DISCONNECTED';
  }
}

/**
 * Deleta recursivamente um diretório e seu conteúdo
 */
function deleteDirectory(dirPath) {
  if (!fs.existsSync(dirPath)) {
    return;
  }
  
  try {
    const files = fs.readdirSync(dirPath);
    files.forEach(file => {
      const filePath = path.join(dirPath, file);
      const stat = fs.statSync(filePath);
      
      if (stat.isDirectory()) {
        deleteDirectory(filePath);
      } else {
        fs.unlinkSync(filePath);
      }
    });
    fs.rmdirSync(dirPath);
  } catch (err) {
    console.log(`⚠️  Erro ao deletar ${dirPath}:`, err.message);
  }
}

/**
 * Desconecta o WhatsApp e limpa a sessão
 */
async function disconnectWhatsApp(_instanceId = null) {
  try {
    console.log('🔌 Desconectando WhatsApp...');
    
    // Fechar conexão primeiro
    await closeConnection();
    
    // Aguardar um pouco para garantir que o cliente foi fechado
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Limpar sessão completamente (deletar diretório inteiro)
    const sessionPath = path.join(__dirname, '../../whatsapp-session');
    if (fs.existsSync(sessionPath)) {
      try {
        console.log('🗑️  Limpando sessão...');
        // Deletar todo o diretório e recriar vazio
        deleteDirectory(sessionPath);
        // Recriar diretório vazio
        fs.mkdirSync(sessionPath, { recursive: true });
        console.log('✅ Sessão limpa completamente');
      } catch (err) {
        console.log('⚠️  Erro ao limpar sessão:', err.message);
        // Tentar deletar arquivos individualmente como fallback
        try {
          const files = fs.readdirSync(sessionPath);
          files.forEach(file => {
            const filePath = path.join(sessionPath, file);
            try {
              if (fs.statSync(filePath).isFile()) {
                fs.unlinkSync(filePath);
              } else {
                deleteDirectory(filePath);
              }
            } catch (fileErr) {
              console.log(`⚠️  Erro ao deletar ${file}:`, fileErr.message);
            }
          });
        } catch (fallbackErr) {
          console.log('⚠️  Erro no fallback de limpeza:', fallbackErr.message);
        }
      }
    }
    
    // Resetar variáveis
    client = null;
    isInitialized = false;
    qrCode = null;
    connectionState = 'DISCONNECTED';
    
    console.log('✅ WhatsApp desconectado com sucesso');
    return { success: true };
  } catch (error) {
    console.error('❌ Erro ao desconectar WhatsApp:', error);
    // Forçar reset mesmo se der erro
    client = null;
    isInitialized = false;
    qrCode = null;
    connectionState = 'DISCONNECTED';
    return { success: false, error: error.message };
  }
}

function setQRFromWebhook() {}

module.exports = {
  initializeWhatsApp,
  sendMessage,
  isConnected,
  getQRCode,
  closeConnection,
  disconnectWhatsApp,
  formatPhoneNumber,
  setQRFromWebhook
};
