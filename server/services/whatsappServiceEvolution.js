/**
 * WhatsApp Service - Evolution API
 * Use WHATSAPP_PROVIDER=evolution no .env
 */

const QRCode = require('qrcode');
const instanceSelector = require('./instanceSelector');

const EVOLUTION_URL = process.env.EVOLUTION_API_URL || 'http://localhost:3000';

let qrCode = null;

const REQUEST_TIMEOUT = 15000;

function inst() {
  return instanceSelector.getCurrentInstance();
}

async function evolutionRequest(method, path, body = null, instanceOverride = null) {
  const instance = instanceOverride || inst();
  const { apiKey } = instance;
  const url = `${EVOLUTION_URL.replace(/\/$/, '')}${path}`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);
  const options = {
    method,
    signal: controller.signal,
    headers: {
      'Content-Type': 'application/json',
      ...(apiKey && { apikey: apiKey })
    }
  };
  if (body && (method === 'POST' || method === 'PUT')) {
    options.body = JSON.stringify(body);
  }
  try {
    const res = await fetch(url, options);
    clearTimeout(timeoutId);
  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = {};
  }
  if (!res.ok) {
    const msg = data?.response?.message?.[0] || data?.error || (res.status === 401 ? 'Não autorizado' : `Evolution API ${res.status}`);
    const err = new Error(msg);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
  } catch (err) {
    clearTimeout(timeoutId);
    if (err.name === 'AbortError') {
      throw new Error(`Evolution API timeout (${REQUEST_TIMEOUT}s) em ${url}`);
    }
    throw err;
  }
}

async function checkEvolutionAvailability() {
  try {
    await evolutionRequest('GET', '/instance/fetchInstances');
  } catch (err) {
    if (err.message?.includes('ECONNREFUSED') || err.message?.includes('fetch failed')) {
      throw new Error(`Evolution API indisponível em ${EVOLUTION_URL}`);
    }
    throw err;
  }
}

async function applyInstanceSettings() {
  try {
    await evolutionRequest('POST', `/settings/set/${inst().instanceName}`, {
      rejectCall: false,
      groupsIgnore: true,
      alwaysOnline: true,
      readMessages: false,
      readStatus: false,
      syncFullHistory: false,
      msgCall: ''
    });
    console.log('📱 Evolution: alwaysOnline ativado, syncFullHistory desativado (conexão mais rápida)');
  } catch (e) {
    console.warn('📱 Evolution: aviso ao aplicar settings:', e.message);
  }
}

async function ensureInstance() {
  let instance = null;
  try {
    const res = await evolutionRequest('GET', `/instance/fetchInstances?instanceName=${inst().instanceName}`);
    const list = Array.isArray(res) ? res : res?.message || (res?.instance ? [res.instance] : []);
    const arr = Array.isArray(list) ? list : [list].filter(Boolean);
    instance = arr.find(i => i?.instanceName === inst().instanceName);
  } catch (err) {
    if (err.status !== 404) throw err;
  }

  const webhookUrl = process.env.EVOLUTION_WEBHOOK_URL || process.env.WEBHOOK_BASE_URL ||
    (process.env.EVOLUTION_API_URL?.replace(':3000', ':3002') || 'http://localhost:3002');

  const webhookUrlFull = `${webhookUrl.replace(/\/$/, '')}/api/whatsapp/webhook-evolution`;

  const webhookForCreate = {
    url: webhookUrlFull,
    events: ['QRCODE_UPDATED', 'CONNECTION_UPDATE'],
    byEvents: false,
    base64: false
  };

  const webhookForSet = {
    url: webhookUrlFull,
    events: ['QRCODE_UPDATED', 'CONNECTION_UPDATE'],
    enabled: true,
    webhookByEvents: false,
    webhookBase64: false
  };

  if (instance) {
    await applyInstanceSettings();
    try {
      await evolutionRequest('POST', `/webhook/set/${inst().instanceName}`, webhookForSet);
      console.log('📱 Evolution: webhook configurado para', webhookUrl);
    } catch (e) {
      console.warn('📱 Evolution: aviso ao configurar webhook:', e.message);
    }
    return instance;
  }

  const createBody = {
    instanceName: inst().instanceName,
    integration: 'WHATSAPP-BAILEYS',
    qrcode: true,
    alwaysOnline: true,
    syncFullHistory: false,
    webhook: webhookForCreate
  };
  try {
    const created = await evolutionRequest('POST', '/instance/create', createBody);
    return created?.instance || created;
  } catch (err) {
    if (err.status === 403 && /already in use/i.test(err.message)) {
      await applyInstanceSettings();
      try {
        await evolutionRequest('POST', `/webhook/set/${inst().instanceName}`, webhookForSet);
      } catch (e) {}
      return { instanceName: inst().instanceName };
    }
    throw err;
  }
}

async function initializeWhatsApp(sessionName = inst().instanceName, forceReconnect = false) {
  try {
    if (forceReconnect) {
      qrCode = null;
      try {
        await evolutionRequest('DELETE', `/instance/logout/${inst().instanceName}`);
      } catch (e) {}
      await new Promise(r => setTimeout(r, 1000));
    }

    console.log('📱 Evolution: verificando API...');
    await checkEvolutionAvailability();
    console.log('📱 Evolution: garantindo instância...');
    await ensureInstance();

    console.log('📱 Evolution: verificando estado...');
    const stateRes = await evolutionRequest('GET', `/instance/connectionState/${inst().instanceName}`);
    const state = stateRes?.instance?.state || stateRes?.state;

    if (state === 'open') {
      qrCode = null;
      console.log('📱 Evolution: já conectado!');
      return { instance: inst().instanceName, connected: true };
    }

    console.log('📱 Evolution: obtendo QR Code...');
    let connectRes = await evolutionRequest('GET', `/instance/connect/${inst().instanceName}`);
    let res = connectRes?.data || connectRes;
    let code = res?.code;
    let base64 = res?.base64 || res?.base64Image || res?.base64ImageUrl;

    if (!code && !base64) {
      try {
        await evolutionRequest('POST', `/instance/restart/${inst().instanceName}`);
        await new Promise(r => setTimeout(r, 4000));
        connectRes = await evolutionRequest('GET', `/instance/connect/${inst().instanceName}`);
        res = connectRes?.data || connectRes;
        code = res?.code;
        base64 = res?.base64 || res?.base64Image || res?.base64ImageUrl;
      } catch (e) {}
    }

    if (base64) {
      qrCode = String(base64).replace(/^data:image\/[^;]+;base64,/, '');
    } else if (code) {
      const dataUrl = await QRCode.toDataURL(code, { type: 'image/png', margin: 2 });
      qrCode = dataUrl.replace(/^data:image\/png;base64,/, '');
    }

    return { instance: inst().instanceName, connected: false };
  } catch (error) {
    qrCode = null;
    console.error('Erro Evolution API:', error.message);
    throw error;
  }
}

function formatPhoneNumber(phone) {
  let cleaned = String(phone || '').replace(/\D/g, '');
  if (cleaned.startsWith('0')) cleaned = cleaned.slice(1);
  if (!cleaned.startsWith('55')) cleaned = '55' + cleaned;
  return cleaned;
}

async function isConnected(instanceId = null) {
  try {
    await checkEvolutionAvailability();
    const instance = instanceId ? instanceSelector.getInstance(instanceId) : inst();
    const res = await evolutionRequest('GET', `/instance/connectionState/${instance.instanceName}`, null, instance);
    const state = res?.instance?.state ?? res?.state ?? res?.data?.instance?.state ?? res?.data?.state;
    const open = state === 'open' || state === 'connected';
    if (open) qrCode = null;
    return open;
  } catch (err) {
    if (err.status === 404) return false;
    throw err;
  }
}

async function getQRCode() {
  try {
    await checkEvolutionAvailability();
    await ensureInstance();
    const connected = await isConnected();
    if (connected) return null;
    if (qrCode) return qrCode;

    let connectRes, res, code, base64;
    const maxRetries = 3;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      connectRes = await evolutionRequest('GET', `/instance/connect/${inst().instanceName}`);
      res = connectRes?.data || connectRes;
      code = res?.code || res?.pairingCode;
      base64 = res?.base64 || res?.base64Image || res?.base64ImageUrl;

      if (code || base64) break;

      if (attempt === 1) {
        try {
          await evolutionRequest('POST', `/instance/restart/${inst().instanceName}`);
          await new Promise(r => setTimeout(r, 5000));
        } catch (e) {
          console.warn('Evolution restart:', e.message);
        }
      } else {
        await new Promise(r => setTimeout(r, 3000));
      }
    }

    if (base64) {
      qrCode = String(base64).replace(/^data:image\/[^;]+;base64,/, '');
      return qrCode;
    }
    if (!code) return null;

    const dataUrl = await QRCode.toDataURL(code, { type: 'image/png', margin: 2 });
    qrCode = dataUrl.replace(/^data:image\/png;base64,/, '');
    return qrCode;
  } catch (err) {
    console.error('Erro ao obter QR:', err.message);
    return null;
  }
}

async function sendMessage(phoneNumber, message, options = {}) {
  const retryCount = typeof options === 'number' ? options : (options.retryCount || 0);
  const instanceOverride = typeof options === 'object' && options.instanceId
    ? instanceSelector.getInstance(options.instanceId)
    : null;
  const instanceToUse = instanceOverride || inst();

  try {
    const connected = await isConnected(instanceToUse.id);
    if (!connected) {
      return { success: false, error: 'WhatsApp não conectado. Escaneie o QR Code.' };
    }

    const number = formatPhoneNumber(phoneNumber);
    if (!number || number.length < 12) {
      return { success: false, error: 'Número inválido' };
    }

    const res = await evolutionRequest('POST', `/message/sendText/${instanceToUse.instanceName}`, {
      number,
      text: message
    }, instanceToUse);

    return {
      success: true,
      messageId: res?.key?.id || res?.messageTimestamp || Date.now().toString(),
      timestamp: new Date().toISOString()
    };
  } catch (error) {
    if (retryCount < 1 && (error.message?.includes('ECONNREFUSED') || error.status >= 500)) {
      await new Promise(r => setTimeout(r, 3000));
      return sendMessage(phoneNumber, message, { ...options, retryCount: retryCount + 1 });
    }
    return {
      success: false,
      error: error.data?.response?.message?.[0] || error.message
    };
  }
}

async function closeConnection(instanceId = null) {
  const instance = instanceId ? instanceSelector.getInstance(instanceId) : inst();
  if (!instance) {
    throw new Error('Instância não encontrada');
  }
  try {
    await evolutionRequest('DELETE', `/instance/logout/${instance.instanceName}`, null, instance);
    console.log(`✅ Instância ${instance.instanceName} desconectada`);
  } catch (e) {
    const msg = (e.message || '').toLowerCase();
    if (msg.includes('connection closed') || msg.includes('disconnected')) {
      console.log(`ℹ️ Instância ${instance.instanceName} já estava desconectada`);
      return;
    }
    console.error(`❌ Erro ao desconectar ${instance.instanceName}:`, e.message);
    throw e;
  }
  qrCode = null;
  if (!instanceId) {
    try {
      await applyInstanceSettings();
    } catch (err) {
      console.warn('Aviso ao aplicar settings após logout:', err.message);
    }
  }
}

async function disconnectWhatsApp(instanceId = null) {
  await closeConnection(instanceId);
  return { success: true };
}

function setQRFromWebhook(base64Data) {
  if (base64Data) {
    qrCode = String(base64Data).replace(/^data:image\/[^;]+;base64,/, '');
  }
}

module.exports = {
  initializeWhatsApp,
  sendMessage,
  isConnected,
  getQRCode,
  closeConnection,
  disconnectWhatsApp,
  formatPhoneNumber,
  setQRFromWebhook,
  getCurrentInstance: () => inst()
};
