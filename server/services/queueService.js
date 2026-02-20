const whatsappService = require('./whatsappService');
const messageService = require('./messageService');

class MessageQueue {
  constructor() {
    this.queue = [];
    this.processing = false;
    this.stats = {
      total: 0,
      sent: 0,
      failed: 0,
      pending: 0
    };
    this.currentProcessing = null;
    this.listeners = [];
  }

  /**
   * Adiciona mensagem à fila
   */
  addToQueue(loan, companyKey, delayMinutes = 7) {
    const queueItem = {
      id: `${loan.id}-${Date.now()}`,
      loan,
      companyKey,
      delayMinutes,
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

    // Iniciar processamento se não estiver processando
    if (!this.processing) {
      this.processQueue();
    }

    return queueItem;
  }

  /**
   * Processa a fila de mensagens
   */
  async processQueue() {
    if (this.processing || this.queue.length === 0) {
      return;
    }

    this.processing = true;
    let isFirstMessage = true; // Flag para identificar a primeira mensagem

    while (this.queue.length > 0) {
      const item = this.queue.shift();
      this.currentProcessing = item;
      this.stats.pending--;

      this.notifyListeners({
        type: 'processing',
        item,
        stats: { ...this.stats }
      });

      try {
        // Delay APÓS a primeira mensagem (não antes)
        // A primeira mensagem é enviada imediatamente
        if (!isFirstMessage) {
          const delayMs = item.delayMinutes * 60 * 1000;
          console.log(`⏳ Aguardando ${item.delayMinutes} minutos antes de enviar próxima mensagem...`);
          await this.sleep(delayMs);
        } else {
          console.log('📤 Enviando primeira mensagem imediatamente...');
          isFirstMessage = false; // Marcar que já enviamos a primeira
        }

        // Gerar mensagem
        const message = messageService.generateMessage(item.loan, item.companyKey);
        
        // Enviar mensagem
        const phoneNumber = item.loan.clients.phone;
        const clientName = item.loan.clients?.name || 'Cliente';
        console.log(`📱 Enviando mensagem para ${clientName} (${phoneNumber})...`);
        
        const result = await whatsappService.sendMessage(phoneNumber, message);

        if (result.success) {
          item.status = 'sent';
          this.stats.sent++;
          console.log(`✅ Mensagem enviada com sucesso para ${clientName}`);
          
          this.notifyListeners({
            type: 'sent',
            item: {
              ...item,
              sentAt: new Date(),
              messageId: result.messageId
            },
            stats: { ...this.stats }
          });
        } else {
          item.status = 'failed';
          item.error = result.error;
          this.stats.failed++;
          console.error(`❌ Erro ao enviar mensagem para ${clientName}:`, result.error);
          
          this.notifyListeners({
            type: 'failed',
            item: {
              ...item,
              failedAt: new Date(),
              error: result.error
            },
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
          item: {
            ...item,
            failedAt: new Date(),
            error: error.message
          },
          stats: { ...this.stats }
        });
      }

      this.currentProcessing = null;
    }

    this.processing = false;
    isFirstMessage = true; // Resetar para próxima execução
  }

  /**
   * Adiciona listener para eventos da fila
   */
  onEvent(callback) {
    this.listeners.push(callback);
  }

  /**
   * Remove listener
   */
  removeListener(callback) {
    this.listeners = this.listeners.filter(listener => listener !== callback);
  }

  /**
   * Notifica todos os listeners
   */
  notifyListeners(event) {
    this.listeners.forEach(listener => {
      try {
        listener(event);
      } catch (error) {
        console.error('Erro ao notificar listener:', error);
      }
    });
  }

  /**
   * Obtém estatísticas
   */
  getStats() {
    return {
      ...this.stats,
      queueLength: this.queue.length,
      processing: this.processing,
      currentProcessing: this.currentProcessing
    };
  }

  /**
   * Limpa a fila
   */
  clearQueue() {
    this.queue = [];
    this.stats.pending = 0;
    this.notifyListeners({
      type: 'cleared',
      stats: { ...this.stats }
    });
  }

  /**
   * Sleep helper
   */
  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Singleton
const messageQueue = new MessageQueue();

module.exports = messageQueue;

