const { exec } = require('child_process');
const http = require('http');

// Sharp removido - não é necessário para o funcionamento básico do bot
// O wpp-connect pode usar sharp opcionalmente para processamento de imagens/stickers
// mas o sistema funciona sem ele

// Aguardar o servidor estar pronto e abrir o navegador
function waitForServer(port, maxAttempts = 30) {
  return new Promise((resolve, reject) => {
    let attempts = 0;
    
    const checkServer = () => {
      attempts++;
      
      const req = http.get(`http://localhost:${port}/health`, (res) => {
        if (res.statusCode === 200) {
          console.log(`\n✅ Servidor rodando em http://localhost:${port}`);
          resolve();
        } else {
          if (attempts < maxAttempts) {
            setTimeout(checkServer, 1000);
          } else {
            reject(new Error('Servidor não respondeu a tempo'));
          }
        }
      });
      
      req.on('error', () => {
        if (attempts < maxAttempts) {
          setTimeout(checkServer, 1000);
        } else {
          reject(new Error('Servidor não iniciou a tempo'));
        }
      });
    };
    
    checkServer();
  });
}

// Abrir navegador
function openBrowser(url) {
  const platform = process.platform;
  let command;
  
  if (platform === 'win32') {
    command = `start ${url}`;
  } else if (platform === 'darwin') {
    command = `open ${url}`;
  } else {
    command = `xdg-open ${url}`;
  }
  
  exec(command, (error) => {
    if (error) {
      console.log(`\n⚠️  Não foi possível abrir o navegador automaticamente.`);
      console.log(`   Acesse manualmente: ${url}`);
    } else {
      console.log(`\n🌐 Navegador aberto em ${url}`);
    }
  });
}

// Iniciar servidor e abrir navegador
async function start() {
  const port = process.env.PORT || 3002;
  const url = `http://localhost:${port}`;
  
  console.log('🚀 Iniciando OmniBot...');
  console.log('⏳ Aguardando servidor iniciar...\n');
  
  try {
    // Importar o servidor
    const { server } = require('./index.js');
    
    // Iniciar servidor
    server.listen(port, async () => {
      console.log(`✅ Servidor rodando na porta ${port}`);
      console.log(`📱 Inicializando WhatsApp (${process.env.WHATSAPP_PROVIDER || 'webjs'})...`);
      console.log(`📱 Aguarde, isso pode levar alguns segundos...\n`);
      
      // Inicializar WhatsApp em background (não bloquear)
      setTimeout(async () => {
        try {
          const whatsappService = require('./services/whatsappService');
          await whatsappService.initializeWhatsApp();
          const connected = await whatsappService.isConnected();
          if (connected) {
            console.log(`✅ WhatsApp conectado!`);
          } else {
            console.log(`📱 WhatsApp não conectado. Escaneie o QR Code no painel.`);
          }
        } catch (error) {
          console.error(`❌ Erro ao inicializar WhatsApp:`, error.message);
          console.log(`⚠️  Você pode inicializar manualmente pelo painel.`);
        }
      }, 1000);
      
      // Aguardar servidor estar pronto e abrir navegador
      setTimeout(async () => {
        try {
          await waitForServer(port);
          
          // Aguardar mais 1 segundo para garantir que tudo está pronto
          await new Promise(resolve => setTimeout(resolve, 1000));
          
          // Abrir navegador
          openBrowser(url);
          
          console.log('\n✨ OmniBot está pronto!');
          console.log(`📱 Acesse: ${url}`);
          console.log(`🌐 O navegador deve abrir automaticamente`);
          console.log(`\n💡 Dica: Você pode compartilhar este executável com outras pessoas!`);
          console.log(`   Elas precisarão apenas configurar o arquivo .env com as credenciais do Supabase.`);
          console.log('\n⚠️  Pressione Ctrl+C para encerrar o servidor.\n');
        } catch (error) {
          console.error('❌ Erro ao aguardar servidor:', error.message);
          console.log(`\n⚠️  Tente acessar manualmente: ${url}`);
        }
      }, 2000);
    });
    
    // Manter o processo vivo
    process.on('SIGINT', async () => {
      console.log('\n\n🛑 Encerrando OmniBot...');
      try {
        const whatsappService = require('./services/whatsappService');
        await whatsappService.closeConnection();
      } catch (e) {}
      server.close(() => {
        console.log('✅ Servidor encerrado');
        process.exit(0);
      });
    });
    
    process.on('SIGTERM', async () => {
      console.log('\n\n🛑 Encerrando OmniBot...');
      try {
        const whatsappService = require('./services/whatsappService');
        await whatsappService.closeConnection();
      } catch (e) {}
      server.close(() => {
        console.log('✅ Servidor encerrado');
        process.exit(0);
      });
    });
    
    // Prevenir que o processo termine
    process.on('uncaughtException', (error) => {
      console.error('❌ Erro não capturado:', error);
      console.log('\n⚠️  O servidor continuará rodando. Tente acessar:', url);
    });
    
    process.on('unhandledRejection', (reason, promise) => {
      console.error('❌ Promise rejeitada não tratada:', reason);
      console.log('\n⚠️  O servidor continuará rodando. Tente acessar:', url);
    });
    
  } catch (error) {
    console.error('❌ Erro ao iniciar servidor:', error);
    console.error('Stack:', error.stack);
    console.log('\n⚠️  Pressione qualquer tecla para sair...');
    process.stdin.setRawMode(true);
    process.stdin.resume();
    process.stdin.on('data', process.exit.bind(process, 1));
  }
}

// Executar com tratamento de erros global
start().catch((error) => {
  console.error('\n❌ Erro fatal ao iniciar:', error);
  console.error('Stack:', error.stack);
  console.log('\n⚠️  Verifique se:');
  console.log('   1. O arquivo .env está configurado corretamente');
  console.log('   2. A pasta client/dist existe (frontend compilado)');
  console.log('   3. A porta 3002 não está sendo usada por outro aplicativo');
  console.log('\n⚠️  Pressione qualquer tecla para sair...');
  
  // Manter o console aberto no Windows
  if (process.platform === 'win32') {
    process.stdin.setRawMode(true);
    process.stdin.resume();
    process.stdin.on('data', () => process.exit(1));
  } else {
    setTimeout(() => process.exit(1), 10000);
  }
});

// Garantir que o processo não termine
setInterval(() => {
  // Manter o processo vivo
}, 1000);

