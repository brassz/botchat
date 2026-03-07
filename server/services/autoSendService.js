const cron = require('node-cron');
const fs = require('fs');
const path = require('path');
const loanService = require('./loanService');
const queueService = require('./queueService');

// Caminho do arquivo de agendamentos
const SCHEDULES_FILE = path.join(__dirname, '../../auto-schedules.json');

// Armazenar agendamentos em memória
let schedules = [];
let cronJobs = {};

// Carregar agendamentos do arquivo
function loadSchedules() {
  try {
    if (fs.existsSync(SCHEDULES_FILE)) {
      const data = fs.readFileSync(SCHEDULES_FILE, 'utf8');
      schedules = JSON.parse(data);
      console.log(`✅ Carregados ${schedules.length} agendamentos automáticos`);
    } else {
      schedules = [];
      saveSchedules();
    }
  } catch (error) {
    console.error('❌ Erro ao carregar agendamentos:', error);
    schedules = [];
  }
}

// Salvar agendamentos no arquivo
function saveSchedules() {
  try {
    fs.writeFileSync(SCHEDULES_FILE, JSON.stringify(schedules, null, 2), 'utf8');
  } catch (error) {
    console.error('❌ Erro ao salvar agendamentos:', error);
  }
}

// Converter dias da semana para formato cron
function daysToCronDays(days) {
  // days: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
  // Retorna: [1, 2, 3, 4, 5, 6, 0] para cron (0 = domingo)
  const dayMap = {
    'sunday': 0,
    'monday': 1,
    'tuesday': 2,
    'wednesday': 3,
    'thursday': 4,
    'friday': 5,
    'saturday': 6
  };
  
  if (days.includes('all')) {
    return '*'; // Todos os dias
  }
  
  return days.map(day => dayMap[day.toLowerCase()]).join(',');
}

// Converter hora (HH:MM) para formato cron
function timeToCron(time) {
  // time: "00:00" -> cron: "0 0"
  const [hours, minutes] = time.split(':');
  return `${minutes} ${hours}`;
}

// Criar expressão cron
function createCronExpression(time, days) {
  const cronMinutes = timeToCron(time);
  const cronDays = daysToCronDays(days);
  
  if (cronDays === '*') {
    // Todos os dias: minuto hora * * *
    return `${cronMinutes} * * *`;
  } else {
    // Dias específicos: minuto hora * * dias (0-6, domingo=0)
    return `${cronMinutes} * * ${cronDays}`;
  }
}

// Executar agendamento
async function executeSchedule(schedule) {
  try {
    const instanceId = schedule.instanceId || null;
    console.log(`🔄 Executando agendamento: ${schedule.name} (${schedule.id})` + (instanceId ? ` [instância: ${instanceId}]` : ''));
    
    const { company, filters } = schedule;
    const delayMinutes = schedule.delayMinutes || 7;
    
    // Se "all", processar todas as empresas
    const companies = company === 'all' 
      ? ['franca', 'litoral', 'mogiana', 'imperatriz']
      : [company];
    
    let totalLoans = 0;
    
    // Processar cada empresa
    for (const comp of companies) {
      let compLoans = [];
      
      // Buscar empréstimos baseado nos filtros
      if (filters.includes('dueToday')) {
        const dueToday = await loanService.getDueTodayLoans(comp);
        compLoans = [...compLoans, ...dueToday];
      }
      
      if (filters.includes('overdue')) {
        const overdue = await loanService.getOverdueLoans(comp);
        compLoans = [...compLoans, ...overdue];
      }
      
      if (filters.includes('installments')) {
        const installments = await loanService.getInstallmentLoans(comp);
        compLoans = [...compLoans, ...installments];
      }
      
      // Remover duplicatas para esta empresa (pode haver overlap entre filtros)
      const uniqueCompLoans = Array.from(
        new Map(compLoans.map(loan => [loan.id, loan])).values()
      );
      
      // Adicionar à fila com a empresa correta e instância (se definida)
      uniqueCompLoans.forEach(loan => {
        queueService.addToQueue(loan, comp, delayMinutes, 'cobranca', instanceId);
      });
      
      totalLoans += uniqueCompLoans.length;
      
      if (uniqueCompLoans.length > 0) {
        console.log(`  📊 ${uniqueCompLoans.length} empréstimos da empresa ${comp.toUpperCase()} adicionados à fila`);
      }
    }
    
    console.log(`📊 Total: ${totalLoans} empréstimos encontrados para o agendamento ${schedule.name}`);
    
    if (totalLoans === 0) {
      console.log(`⚠️  Nenhum empréstimo encontrado para o agendamento ${schedule.name}`);
      return;
    }
    
    console.log(`✅ ${totalLoans} empréstimos adicionados à fila pelo agendamento ${schedule.name}`);
    
    // Atualizar última execução
    schedule.lastRun = new Date().toISOString();
    schedule.runCount = (schedule.runCount || 0) + 1;
    saveSchedules();
    
  } catch (error) {
    console.error(`❌ Erro ao executar agendamento ${schedule.name}:`, error);
  }
}

// Criar job cron para um agendamento
function createCronJob(schedule) {
  const cronExpression = createCronExpression(schedule.time, schedule.days);
  
  console.log(`📅 Criando agendamento: ${schedule.name}`);
  console.log(`   Horário: ${schedule.time}`);
  console.log(`   Dias: ${schedule.days.join(', ')}`);
  console.log(`   Expressão Cron: ${cronExpression}`);
  
  const job = cron.schedule(cronExpression, () => {
    executeSchedule(schedule);
  }, {
    scheduled: true,
    timezone: 'America/Sao_Paulo' // Ajustar para o timezone correto
  });
  
  cronJobs[schedule.id] = job;
  return job;
}

// Inicializar todos os agendamentos
function initializeSchedules() {
  loadSchedules();
  
  // Parar todos os jobs existentes
  Object.values(cronJobs).forEach(job => job.stop());
  cronJobs = {};
  
  // Criar jobs para agendamentos ativos
  schedules.filter(s => s.active !== false).forEach(schedule => {
    createCronJob(schedule);
  });
  
  console.log(`✅ ${Object.keys(cronJobs).length} agendamentos automáticos ativos`);
}

// Criar novo agendamento
function createSchedule(scheduleData) {
  const schedule = {
    id: `schedule_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    name: scheduleData.name,
    company: scheduleData.company,
    time: scheduleData.time, // "00:00"
    days: scheduleData.days, // ['all'] ou ['monday', 'tuesday']
    filters: scheduleData.filters, // ['dueToday', 'overdue', 'installments']
    delayMinutes: scheduleData.delayMinutes || 7,
    instanceId: scheduleData.instanceId || null, // Instância WhatsApp que fará a cobrança
    active: scheduleData.active !== false,
    createdAt: new Date().toISOString(),
    lastRun: null,
    runCount: 0
  };
  
  schedules.push(schedule);
  saveSchedules();
  
  // Criar job cron se estiver ativo
  if (schedule.active) {
    createCronJob(schedule);
  }
  
  return schedule;
}

// Atualizar agendamento
function updateSchedule(id, updates) {
  const index = schedules.findIndex(s => s.id === id);
  if (index === -1) {
    throw new Error('Agendamento não encontrado');
  }
  
  // Parar job existente
  if (cronJobs[id]) {
    cronJobs[id].stop();
    delete cronJobs[id];
  }
  
  // Atualizar dados
  schedules[index] = { ...schedules[index], ...updates, updatedAt: new Date().toISOString() };
  saveSchedules();
  
  // Recriar job se estiver ativo
  if (schedules[index].active !== false) {
    createCronJob(schedules[index]);
  }
  
  return schedules[index];
}

// Deletar agendamento
function deleteSchedule(id) {
  const index = schedules.findIndex(s => s.id === id);
  if (index === -1) {
    throw new Error('Agendamento não encontrado');
  }
  
  // Parar job
  if (cronJobs[id]) {
    cronJobs[id].stop();
    delete cronJobs[id];
  }
  
  schedules.splice(index, 1);
  saveSchedules();
  
  return true;
}

// Obter todos os agendamentos
function getAllSchedules() {
  return schedules;
}

// Obter agendamento por ID
function getScheduleById(id) {
  return schedules.find(s => s.id === id);
}

// Inicializar ao carregar o módulo
initializeSchedules();

module.exports = {
  createSchedule,
  updateSchedule,
  deleteSchedule,
  getAllSchedules,
  getScheduleById,
  initializeSchedules,
  executeSchedule // Para testes manuais
};

