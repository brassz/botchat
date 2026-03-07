const { app, BrowserWindow } = require('electron');
const path = require('path');
const http = require('http');

let mainWindow = null;
const PORT = process.env.PORT || 3002;
const SERVER_URL = `http://localhost:${PORT}`;

// Função para verificar se o servidor está rodando
function checkServer(maxAttempts = 30) {
  return new Promise((resolve, reject) => {
    let attempts = 0;
    
    const check = () => {
      attempts++;
      const req = http.get(`${SERVER_URL}/health`, (res) => {
        if (res.statusCode === 200) {
          resolve();
        } else {
          if (attempts < maxAttempts) {
            setTimeout(check, 1000);
          } else {
            reject(new Error('Servidor não respondeu'));
          }
        }
      });
      
      req.on('error', () => {
        if (attempts < maxAttempts) {
          setTimeout(check, 1000);
        } else {
          reject(new Error('Servidor não iniciou'));
        }
      });
      
      req.setTimeout(2000, () => {
        req.destroy();
        if (attempts < maxAttempts) {
          setTimeout(check, 1000);
        } else {
          reject(new Error('Timeout ao verificar servidor'));
        }
      });
    };
    
    check();
  });
}

// Iniciar servidor Express em processo separado
function startServer() {
  return new Promise((resolve, reject) => {
    // Importar e iniciar servidor diretamente (mais eficiente que processo separado)
    try {
      const { server } = require('./server/index.js');
      
      // Servidor já inicia automaticamente quando importado (ver server/index.js)
      // Apenas aguardar estar pronto
      console.log('📡 Iniciando servidor Express...');
      
      // Aguardar servidor estar pronto
      setTimeout(async () => {
        try {
          await checkServer();
          console.log('✅ Servidor Express iniciado com sucesso!');
          resolve();
        } catch (error) {
          console.error('❌ Erro ao aguardar servidor:', error.message);
          reject(error);
        }
      }, 2000);
    } catch (error) {
      console.error('❌ Erro ao importar servidor:', error);
      reject(error);
    }
    
  });
}

// Criar janela do Electron
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1200,
    minHeight: 700,
    icon: path.join(__dirname, 'assets', 'icon.png'), // Opcional: adicionar ícone
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      enableRemoteModule: false,
      webSecurity: true
    },
    show: false, // Não mostrar até carregar
    title: 'OmniBot - Painel de Cobrança'
  });
  
  // Carregar aplicação
  mainWindow.loadURL(SERVER_URL);
  
  // Mostrar janela quando estiver pronta
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    console.log('✅ Janela do Electron aberta!');
    
    // Focar na janela
    if (process.platform === 'darwin') {
      app.dock.show();
    }
    mainWindow.focus();
  });
  
  // Abrir DevTools em desenvolvimento (opcional)
  if (process.env.NODE_ENV === 'development') {
    mainWindow.webContents.openDevTools();
  }
  
  // Tratamento de erros de carregamento
  mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription) => {
    console.error(`❌ Erro ao carregar: ${errorCode} - ${errorDescription}`);
    
    // Tentar recarregar após alguns segundos
    setTimeout(() => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.reload();
      }
    }, 3000);
  });
  
  // Fechar janela
  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// Quando o Electron estiver pronto
app.whenReady().then(async () => {
  console.log('🚀 Iniciando OmniBot...');
  
  try {
    // Iniciar servidor primeiro
    await startServer();
    
    // Criar janela
    createWindow();
    
    console.log('✨ OmniBot está pronto!');
  } catch (error) {
    console.error('❌ Erro ao iniciar:', error);
    
    // Criar janela mesmo com erro (pode mostrar mensagem de erro)
    createWindow();
    
    // Tentar recarregar após alguns segundos
    setTimeout(() => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.reload();
      }
    }, 5000);
  }
});

// Quando todas as janelas forem fechadas (exceto macOS)
app.on('window-all-closed', () => {
  // No macOS, apps normalmente continuam rodando mesmo sem janelas
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// Reativar quando clicar no ícone do dock (macOS)
app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// Encerrar servidor quando o app for fechado
app.on('before-quit', () => {
  console.log('🛑 Encerrando OmniBot...');
  // O servidor será encerrado automaticamente quando o processo Node.js terminar
});

// Tratamento de erros não capturados
process.on('uncaughtException', (error) => {
  console.error('❌ Erro não capturado:', error);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Promise rejeitada:', reason);
});

