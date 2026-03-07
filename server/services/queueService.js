const whatsappService = require('./whatsappService');
const messageService = require('./messageService');

const MESSAGE_TYPE_COBRANCA = 'cobranca';
const MESSAGE_TYPE_REMARKETING = 'remarketing';
const MESSAGE_TYPE_REMINDER = 'reminder';

class MessageQueue {
  constructor() {
    this.queue = [];
    this.processing = false;
    this.stopRequested = false;
    this.stats = {
      total: 0,
      sent: 0,
      failed: 0,
      pending: 0
    };
    this.currentProcessing = null;
    this.listeners = [];
  }

  addToQueue(loan, companyKey, delayMinutes = 7, messageType = MESSAGE_TYPE_COBRANCA, instanceId = null) {
    const queueItem = {
      id: `${loan.id}-${Date.now()}`,
      loan,
      companyKey,
      delayMinutes,
      messageType,
      instanceId: instanceId || null,
      addedAt: new Date(),
      status: 'pending'
    };

    this.queue.push(queueItem);
    this.stats.total++;
    this.stats.pending++;

    this.notifyListeners({
      type: 'added',
      item: queueItem,
      stats: { ...this.stats }
    });

    if (!this.processing) {
      this.processQueue();
    }

    return queueItem;
  }

  async processQueue() {
    if (this.processing || this.queue.length === 0) {
      return;
    }

    this.processing = true;
    this.stopRequested = false;
    let isFirstMessage = true;

    while (this.queue.length > 0 && !this.stopRequested) {
      const item = this.queue.shift();
      this.currentProcessing = item;
      this.stats.pending--;

      this.notifyListeners({
        type: 'processing',
        item,
        stats: { ...this.stats }
      });

      try {
        if (!isFirstMessage) {
          const delayMs = item.delayMinutes * 60 * 1000;
          console.log(`⏳ Aguardando ${item.delayMinutes} minutos antes de enviar próxima mensagem...`);
          await this.sleepInterruptible(delayMs);
          if (this.stopRequested) break;
        } else {
          console.log('📤 Enviando primeira mensagem imediatamente...');
          isFirstMessage = false;
        }

        let message;
        if (item.messageType === MESSAGE_TYPE_REMARKETING) {
          message = messageService.generateRemarketingMessage();
        } else if (item.messageType === MESSAGE_TYPE_REMINDER) {
          message = messageService.generateReminderMessage(item.loan, item.companyKey);
        } else {
          message = messageService.generateMessage(item.loan, item.companyKey);
        }

        const phoneNumber = item.loan.clients.phone;
        const clientName = item.loan.clients?.name || 'Cliente';
        const logPrefix = item.instanceId ? `[${item.instanceId}] ` : '';
        console.log(`📱 ${logPrefix}Enviando mensagem para ${clientName} (${phoneNumber})...`);

        const useEvolution = process.env.WHATSAPP_PROVIDER === 'evolution';
        const result = item.instanceId && useEvolution
          ? await whatsappService.sendMessage(phoneNumber, message, { instanceId: item.instanceId })
          : await whatsappService.sendMessage(phoneNumber, message);

        if (result.success) {
          item.status = 'sent';
          this.stats.sent++;
          console.log(`✅ Mensagem enviada com sucesso para ${clientName}`);

          this.notifyListeners({
            type: 'sent',
            item: { ...item, sentAt: new Date(), messageId: result.messageId },
            stats: { ...this.stats }
          });
        } else {
          item.status = 'failed';
          item.error = result.error;
          this.stats.failed++;
          console.error(`❌ Erro ao enviar mensagem para ${clientName}:`, result.error);

          this.notifyListeners({
            type: 'failed',
            item: { ...item, failedAt: new Date(), error: result.error },
            stats: { ...this.stats }
          });
        }
      } catch (error) {
        item.status = 'failed';
        item.error = error.message;
        this.stats.failed++;
        console.error(`❌ Erro ao processar mensagem:`, error);

        this.notifyListeners({
          type: 'failed',
          item: { ...item, failedAt: new Date(), error: error.message },
          stats: { ...this.stats }
        });
      }

      this.currentProcessing = null;
    }

    this.processing = false;
    this.currentProcessing = null;
    isFirstMessage = true;
  }

  onEvent(callback) {
    this.listeners.push(callback);
  }

  removeListener(callback) {
    this.listeners = this.listeners.filter(l => l !== callback);
  }

  notifyListeners(event) {
    this.listeners.forEach(l => {
      try { l(event); } catch (e) { console.error('queue listener error:', e); }
    });
  }

  getStats() {
    return {
      ...this.stats,
      queueLength: this.queue.length,
      processing: this.processing,
      currentProcessing: this.currentProcessing
    };
  }

  clearQueue() {
    this.queue = [];
    this.stats.pending = 0;
    this.notifyListeners({ type: 'cleared', stats: { ...this.stats } });
  }

  stopQueue() {
    this.stopRequested = true;
    this.queue = [];
    this.stats.pending = 0;
    this.notifyListeners({ type: 'stopped', stats: { ...this.stats } });
    console.log('🛑 Envio de mensagens interrompido');
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async sleepInterruptible(ms) {
    const interval = 1000;
    let elapsed = 0;
    while (elapsed < ms && !this.stopRequested) {
      await this.sleep(Math.min(interval, ms - elapsed));
      elapsed += interval;
    }
  }
}

const messageQueue = new MessageQueue();

module.exports = messageQueue;
