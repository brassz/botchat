const express = require('express');
const cors = require('cors');
const http = require('http');
const socketIo = require('socket.io');
require('dotenv').config();

const whatsappService = require('./services/whatsappService');
const loanService = require('./services/loanService');
const queueService = require('./services/queueService');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Socket.IO para comunicação em tempo real
io.on('connection', (socket) => {
  console.log('✅ Cliente conectado:', socket.id);

  // Enviar estatísticas iniciais
  socket.emit('stats', queueService.getStats());

  // Listener para eventos da fila
  queueService.onEvent((event) => {
    socket.emit('queue-event', event);
  });

  socket.on('disconnect', () => {
    console.log('❌ Cliente desconectado:', socket.id);
  });
});

// Rotas

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Inicializar WhatsApp
app.post('/api/whatsapp/init', async (req, res) => {
  try {
    const forceReconnect = req.body.forceReconnect || false;
    console.log('📱 Iniciando WhatsApp via API...', forceReconnect ? '(forçando reconexão)' : '');
    
    // Inicializar em background para não travar a resposta
    whatsappService.initializeWhatsApp('omnibot-session', forceReconnect).catch(err => {
      console.error('❌ Erro ao inicializar WhatsApp em background:', err);
    });
    
    // Aguardar um pouco para verificar se inicializou
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    const connected = await whatsappService.isConnected();
    
    res.json({ 
      success: true, 
      connected,
      message: connected 
        ? 'WhatsApp conectado com sucesso!' 
        : 'WhatsApp inicializando... Aguarde o QR Code aparecer no painel.'
    });
  } catch (error) {
    console.error('❌ Erro na rota /api/whatsapp/init:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message || 'Erro desconhecido ao inicializar WhatsApp',
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

// Verificar status da conexão
app.get('/api/whatsapp/status', async (req, res) => {
  try {
    const connected = await whatsappService.isConnected();
    res.json({ connected });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Obter QR Code
app.get('/api/whatsapp/qrcode', async (req, res) => {
  try {
    const qr = await whatsappService.getQRCode();
    const connected = await whatsappService.isConnected();
    res.json({ 
      qr, 
      connected,
      hasQR: !!qr 
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Desconectar WhatsApp
app.post('/api/whatsapp/disconnect', async (req, res) => {
  try {
    console.log('🔌 Desconectando WhatsApp via API...');
    const result = await whatsappService.disconnectWhatsApp();
    
    if (result.success) {
      res.json({ 
        success: true, 
        message: 'WhatsApp desconectado com sucesso. Um novo QR Code será gerado ao reinicializar.' 
      });
    } else {
      res.status(500).json({ 
        success: false, 
        error: result.error || 'Erro ao desconectar WhatsApp' 
      });
    }
  } catch (error) {
    console.error('❌ Erro na rota /api/whatsapp/disconnect:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message || 'Erro desconhecido ao desconectar WhatsApp' 
    });
  }
});

// Buscar empréstimos vencidos
app.get('/api/loans/overdue', async (req, res) => {
  try {
    const company = req.query.company || null;
    const loans = await loanService.getOverdueLoans(company);
    res.json({ success: true, data: loans, count: loans.length });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Buscar empréstimos que vencem hoje
app.get('/api/loans/due-today', async (req, res) => {
  try {
    const company = req.query.company || null;
    const loans = await loanService.getDueTodayLoans(company);
    res.json({ success: true, data: loans, count: loans.length });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Buscar parcelamentos
app.get('/api/loans/installments', async (req, res) => {
  try {
    const company = req.query.company || null;
    const loans = await loanService.getInstallmentLoans(company);
    res.json({ success: true, data: loans, count: loans.length });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Buscar todos os empréstimos para cobrança
// Busca: vencidos (overdue) + due_today + installments
app.get('/api/loans/all', async (req, res) => {
  try {
    const company = req.query.company || null;
    const [overdue, dueToday, installments] = await Promise.all([
      loanService.getOverdueLoans(company),
      loanService.getDueTodayLoans(company),
      loanService.getInstallmentLoans(company)
    ]);

    const allLoans = [...overdue, ...dueToday, ...installments];
    
    res.json({ 
      success: true, 
      data: allLoans, 
      count: allLoans.length,
      breakdown: {
        overdue: overdue.length,
        dueToday: dueToday.length,
        installments: installments.length
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Adicionar empréstimos à fila de envio
app.post('/api/queue/add', async (req, res) => {
  try {
    const { loans, companyKey, delayMinutes } = req.body;

    if (!loans || !Array.isArray(loans) || loans.length === 0) {
      return res.status(400).json({ 
        success: false, 
        error: 'Lista de empréstimos é obrigatória' 
      });
    }

    if (!companyKey) {
      return res.status(400).json({ 
        success: false, 
        error: 'Chave da empresa é obrigatória' 
      });
    }

    const delay = delayMinutes || 7;
    const addedItems = [];

    for (const loan of loans) {
      const item = queueService.addToQueue(loan, companyKey, delay);
      addedItems.push(item);
    }

    res.json({ 
      success: true, 
      message: `${addedItems.length} empréstimo(s) adicionado(s) à fila`,
      items: addedItems,
      stats: queueService.getStats()
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Obter estatísticas da fila
app.get('/api/queue/stats', (req, res) => {
  try {
    const stats = queueService.getStats();
    res.json({ success: true, stats });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Limpar fila
app.post('/api/queue/clear', (req, res) => {
  try {
    queueService.clearQueue();
    res.json({ success: true, message: 'Fila limpa com sucesso' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Enviar mensagem de teste
app.post('/api/test/send', async (req, res) => {
  try {
    const { phoneNumber, message } = req.body;

    if (!phoneNumber || !message) {
      return res.status(400).json({ 
        success: false, 
        error: 'Número de telefone e mensagem são obrigatórios' 
      });
    }

    const result = await whatsappService.sendMessage(phoneNumber, message);
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Iniciar servidor
server.listen(PORT, async () => {
  console.log(`🚀 Servidor rodando na porta ${PORT}`);
  console.log(`📱 Inicializando WhatsApp (open-wa)...`);
  console.log(`📱 Aguarde, isso pode levar alguns segundos...`);
  console.log(`📱 Se aparecer um QR Code, escaneie com seu WhatsApp`);
  
  try {
    await whatsappService.initializeWhatsApp();
    const connected = await whatsappService.isConnected();
    if (connected) {
      console.log('✅ WhatsApp conectado com sucesso!');
    } else {
      console.log('⚠️  WhatsApp inicializado, mas não conectado ainda.');
      console.log('⚠️  Aguarde o QR Code aparecer ou inicialize manualmente via /api/whatsapp/init');
    }
  } catch (error) {
    console.error('❌ Erro ao inicializar WhatsApp:', error.message);
    console.log('⚠️  Você pode inicializar manualmente via /api/whatsapp/init');
    console.log('⚠️  Ou aguarde alguns segundos e tente novamente');
  }
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('🛑 Encerrando servidor...');
  await whatsappService.closeConnection();
  server.close(() => {
    console.log('✅ Servidor encerrado');
    process.exit(0);
  });
});

