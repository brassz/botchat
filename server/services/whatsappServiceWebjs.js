/**
 * WhatsApp Service - whatsapp-web.js
 * https://wwebjs.dev/
 */

const { Client, LocalAuth } = require('whatsapp-web.js');
const QRCode = require('qrcode');
const path = require('path');
const fs = require('fs');

let client = null;
let isInitialized = false;
let qrCode = null;
let initPromise = null; // evita múltiplas chamadas simultâneas

const sessionPath = path.join(__dirname, '../../whatsapp-session');

function formatPhoneNumber(phone) {
  let cleaned = String(phone || '').replace(/\D/g, '');
  if (cleaned.startsWith('0')) cleaned = cleaned.slice(1);
  if (!cleaned.startsWith('55')) cleaned = '55' + cleaned;
  return cleaned + '@c.us';
}

async function initializeWhatsApp(sessionName = 'omnibot-session', forceReconnect = false, retryCount = 0) {
  const maxRetries = 2;

  // Evita múltiplas inits concorrentes
  if (initPromise && !forceReconnect && retryCount === 0) {
    return initPromise;
  }

  const doInit = async () => {
  if (forceReconnect) {
    await closeConnection();
    qrCode = null;
    if (fs.existsSync(sessionPath)) {
      try {
        fs.rmSync(sessionPath, { recursive: true });
      } catch (e) {}
    }
    await new Promise(r => setTimeout(r, 1500));
  }

  if (client && isInitialized && !forceReconnect) {
    return { connected: await isConnected() };
  }

  const authDir = path.join(sessionPath, 'wwebjs_auth');
  if (!fs.existsSync(path.dirname(authDir))) {
    fs.mkdirSync(path.dirname(authDir), { recursive: true });
  }

  console.log('📱 Inicializando WhatsApp (whatsapp-web.js)...');

  client = new Client({
      authStrategy: new LocalAuth({
        dataPath: authDir,
        clientId: sessionName
      }),
      puppeteer: {
        headless: true,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-accelerated-2d-canvas',
          '--no-first-run',
          '--disable-gpu',
          '--disable-extensions',
          '--disable-software-rasterizer',
          '--disable-background-networking',
          '--disable-default-apps',
          '--disable-sync'
        ]
      }
    });

    client.on('qr', async (qr) => {
      try {
        const dataUrl = await QRCode.toDataURL(qr, { type: 'image/png', margin: 2 });
        qrCode = dataUrl.replace(/^data:image\/png;base64,/, '');
        console.log('📱 QR Code gerado! (disponível no painel)');
      } catch (e) {
        console.warn('Erro ao gerar QR:', e.message);
      }
    });

  client.on('ready', () => {
    isInitialized = true;
    qrCode = null;
    console.log('✅ WhatsApp conectado (whatsapp-web.js)!');
  });

  client.on('authenticated', () => {
    console.log('📱 Autenticado!');
  });

  client.on('auth_failure', (msg) => {
    console.error('❌ Falha de autenticação:', msg);
  });

  client.on('disconnected', (reason) => {
    isInitialized = false;
    qrCode = null;
    console.log('⚠️ WhatsApp desconectado:', reason);
  });

  try {
    await client.initialize();
  } catch (err) {
    const isRecoverable = err.message && (
      err.message.includes('browser is already running') ||
      err.message.includes('Target closed') ||
      (err.name === 'TargetCloseError')
    );
    if (isRecoverable && retryCount < maxRetries) {
      console.warn('⚠️ Erro transitório do browser. Encerrando e tentando novamente...');
      try { await client.destroy(); } catch (e) {}
      client = null;
      isInitialized = false;
      const { execSync } = require('child_process');
      try { execSync('pkill -f "wwebjs_auth" 2>/dev/null || true', { stdio: 'ignore' }); } catch (e) {}
      await new Promise(r => setTimeout(r, 10000));
      return initializeWhatsApp(sessionName, false, retryCount + 1);
    }
    throw err;
  }

  await new Promise(r => setTimeout(r, 3000));
  const connected = await isConnected();
  return { connected };
  };

  initPromise = doInit();
  try {
    const result = await initPromise;
    return result;
  } finally {
    initPromise = null;
  }
}

async function isConnected() {
  try {
    if (!client) return false;
    const state = await client.getState();
    const ok = state === 'CONNECTED';
    if (ok) qrCode = null;
    return ok;
  } catch (e) {
    return false;
  }
}

async function getQRCode() {
  try {
    if (await isConnected()) return null;
  } catch (e) {}

  if (qrCode) return qrCode;

  if (!client) {
    initializeWhatsApp().catch(() => {});
  }
  await new Promise(r => setTimeout(r, 2500));
  return qrCode;
}

async function sendMessage(phoneNumber, message, retryCount = 0) {
  const maxRetries = 1;

  try {
    if (!client || !isInitialized) {
      await initializeWhatsApp();
    }

    const connected = await isConnected();
    if (!connected) {
      return { success: false, error: 'WhatsApp não conectado. Escaneie o QR Code no painel.' };
    }

    const chatId = formatPhoneNumber(phoneNumber);
    const result = await client.sendMessage(chatId, message);

    return {
      success: true,
      messageId: result.id?._serialized || result.id || Date.now().toString(),
      timestamp: new Date().toISOString()
    };
  } catch (error) {
    console.error('Erro ao enviar mensagem:', error.message);

    const needsRetry =
      (error.message && (error.message.includes('disconnected') || error.message.includes('not authenticated'))) ||
      (retryCount < maxRetries);

    if (needsRetry && retryCount < maxRetries) {
      try {
        await closeConnection();
      } catch (e) {}
      client = null;
      isInitialized = false;
      await new Promise(r => setTimeout(r, 4000));
      return sendMessage(phoneNumber, message, retryCount + 1);
    }

    return { success: false, error: error.message };
  }
}

async function closeConnection() {
  try {
    if (client) {
      await client.destroy();
    }
  } catch (e) {}
  client = null;
  isInitialized = false;
  qrCode = null;
}

async function disconnectWhatsApp(_instanceId = null) {
  try {
    await closeConnection();
    if (fs.existsSync(sessionPath)) {
      try {
        fs.rmSync(sessionPath, { recursive: true });
      } catch (e) {}
    }
    return { success: true };
  } catch (e) {
    return { success: false, error: e.message };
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
