/**
 * WhatsApp Service - Seletor de provedor
 * WHATSAPP_PROVIDER=webjs (padrão) | wppconnect | evolution
 */

const provider = (process.env.WHATSAPP_PROVIDER || 'webjs').toLowerCase();

let service;
if (provider === 'evolution') {
  service = require('./whatsappServiceEvolution');
} else if (provider === 'wppconnect') {
  service = require('./whatsappServiceWppconnect');
} else {
  service = require('./whatsappServiceWebjs');
}

module.exports = service;
