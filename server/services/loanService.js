const { getSupabaseClient } = require('../config/database');

/**
 * Obtém a data de hoje no formato YYYY-MM-DD (data local do servidor)
 * Usa o fuso horário do servidor para evitar problemas de UTC
 */
function getTodayLocal() {
  // Criar data com o fuso horário local
  const now = new Date();
  
  // Obter componentes da data local (não UTC)
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  
  const todayLocal = `${year}-${month}-${day}`;
  
  // Log para debug (pode remover depois)
  console.log(`📅 Data local calculada: ${todayLocal} (UTC seria: ${now.toISOString().split('T')[0]})`);
  
  return todayLocal;
}

/**
 * Busca empréstimos vencidos
 */
async function getOverdueLoans(company = null) {
  try {
    const supabase = getSupabaseClient(company);
    const today = getTodayLocal();
    
    let query = supabase
      .from('loans')
      .select(`
        *,
        clients (
          id,
          name,
          phone,
          email,
          cpf
        )
      `)
      .lt('due_date', today)
      .not('status', 'in', '(paid,cancelled)');

    const { data, error } = await query;

    if (error) throw error;

    // Usar valores diretamente do banco de dados
    // Campos do banco: amount/original_amount (sem juros), total_amount (com juros), interest_rate (%)
    const loansWithCalculations = data.map((loan) => {
      // Valores do banco
      const originalAmount = parseFloat(loan.original_amount || loan.amount || 0); // Valor original sem juros
      const totalAmount = parseFloat(loan.total_amount || 0); // Valor total com juros
      const interestRate = parseFloat(loan.interest_rate || 0); // Taxa de juros em porcentagem
      
      // O valor restante é o total_amount (já inclui juros)
      const remainingAmount = totalAmount;
      
      // Calcular apenas para exibição visual: valor sem juros + juros = valor total
      const amountWithoutInterest = originalAmount; // Valor sem juros = original_amount
      const interest = totalAmount - originalAmount; // Juros = total_amount - original_amount
      
      return {
        ...loan,
        originalAmount, // Valor original sem juros (original_amount ou amount)
        remainingAmount, // Valor restante = total_amount (já inclui juros)
        interest, // Juros calculados (total_amount - original_amount)
        interestRate, // Taxa de juros em porcentagem
        amountWithoutInterest, // Valor sem juros = original_amount
        fine: 0, // Multas não devem ser buscadas
        totalDue: totalAmount // Total devido = total_amount
      };
    });

    return loansWithCalculations;
  } catch (error) {
    console.error('Erro ao buscar empréstimos vencidos:', error);
    throw error;
  }
}

/**
 * Obtém a data de amanhã no formato YYYY-MM-DD
 */
function getTomorrowLocal() {
  const now = new Date();
  now.setDate(now.getDate() + 1);
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Busca empréstimos que vencem amanhã (due_date = amanhã)
 */
async function getDueTomorrowLoans(company = null) {
  try {
    const supabase = getSupabaseClient(company);
    const tomorrow = getTomorrowLocal();

    let query = supabase
      .from('loans')
      .select(`
        *,
        clients (
          id,
          name,
          phone,
          email,
          cpf
        )
      `)
      .gte('due_date', tomorrow)
      .lte('due_date', tomorrow)
      .not('status', 'in', '(paid,cancelled)');

    const { data, error } = await query;

    if (error) throw error;

    const loansWithCalculations = (data || []).map((loan) => {
      const originalAmount = parseFloat(loan.original_amount || loan.amount || 0);
      const totalAmount = parseFloat(loan.total_amount || 0);
      const interestRate = parseFloat(loan.interest_rate || 0);
      const remainingAmount = totalAmount;
      const interest = totalAmount - originalAmount;

      return {
        ...loan,
        originalAmount,
        remainingAmount,
        interest,
        interestRate,
        amountWithoutInterest: originalAmount,
        fine: 0,
        totalDue: totalAmount
      };
    });

    console.log(`🔔 Lembretes: encontrados ${loansWithCalculations.length} empréstimos que vencem amanhã (${tomorrow})`);
    return loansWithCalculations;
  } catch (error) {
    console.error('Erro ao buscar empréstimos que vencem amanhã:', error);
    throw error;
  }
}

/**
 * Busca empréstimos que vencem hoje (due_date = hoje)
 */
async function getDueTodayLoans(company = null) {
  try {
    const supabase = getSupabaseClient(company);
    const today = getTodayLocal();
    
    // Usar range de datas para garantir que pegue todos os empréstimos do dia
    // Isso evita problemas de fuso horário
    const startOfDay = `${today} 00:00:00`;
    const endOfDay = `${today} 23:59:59`;
    
    let query = supabase
      .from('loans')
      .select(`
        *,
        clients (
          id,
          name,
          phone,
          email,
          cpf
        )
      `)
      .gte('due_date', today)
      .lte('due_date', today)
      .not('status', 'in', '(paid,cancelled)');

    console.log(`🔍 Buscando empréstimos com due_date = ${today} (usando range gte/lte)`);
    const { data, error } = await query;
    
    if (error) {
      console.error('❌ Erro na query:', error);
      throw error;
    }
    
    if (data && data.length > 0) {
      console.log(`✅ Encontrados ${data.length} empréstimos que vencem hoje`);
      // Log das datas encontradas para debug
      data.slice(0, 3).forEach(loan => {
        console.log(`   - ID: ${loan.id}, due_date: ${loan.due_date}`);
      });
    } else {
      console.log(`⚠️  Nenhum empréstimo encontrado com due_date = ${today}`);
    }

    if (error) throw error;

    // Usar valores diretamente do banco de dados
    // Campos do banco: amount/original_amount (sem juros), total_amount (com juros), interest_rate (%)
    const loansWithCalculations = data.map((loan) => {
      // Valores do banco
      const originalAmount = parseFloat(loan.original_amount || loan.amount || 0); // Valor original sem juros
      const totalAmount = parseFloat(loan.total_amount || 0); // Valor total com juros
      const interestRate = parseFloat(loan.interest_rate || 0); // Taxa de juros em porcentagem
      
      // O valor restante é o total_amount (já inclui juros)
      const remainingAmount = totalAmount;
      
      // Calcular apenas para exibição visual: valor sem juros + juros = valor total
      const amountWithoutInterest = originalAmount; // Valor sem juros = original_amount
      const interest = totalAmount - originalAmount; // Juros = total_amount - original_amount
      
      return {
        ...loan,
        originalAmount, // Valor original sem juros (original_amount ou amount)
        remainingAmount, // Valor restante = total_amount (já inclui juros)
        interest, // Juros calculados (total_amount - original_amount)
        interestRate, // Taxa de juros em porcentagem
        amountWithoutInterest, // Valor sem juros = original_amount
        fine: 0, // Sem multa para empréstimos que vencem hoje
        totalDue: totalAmount // Total devido = total_amount
      };
    });

    return loansWithCalculations;
  } catch (error) {
    console.error('Erro ao buscar empréstimos que vencem hoje:', error);
    throw error;
  }
}

/**
 * Busca todos os parcelamentos da tabela installments
 */
async function getInstallmentLoans(company = null) {
  try {
    const supabase = getSupabaseClient(company);
    
    // Buscar TODOS os parcelamentos da tabela installments (sem filtro de data)
    let query = supabase
      .from('installments')
      .select(`
        *,
        clients (
          id,
          name,
          phone,
          email,
          cpf
        )
      `)
      .not('status', 'in', '(paid,cancelled)');

    console.log(`🔍 Buscando TODOS os installments (sem filtro de data)`);
    const { data, error } = await query;
    
    if (error) {
      console.error('❌ Erro na query installments:', error);
      throw error;
    }
    
    if (data && data.length > 0) {
      console.log(`✅ Encontrados ${data.length} installments (todos)`);
    } else {
      console.log(`⚠️  Nenhum installment encontrado`);
    }

    // Transformar installments para o formato de loans
    // Campos da tabela installments: total_amount, installment_amount, first_due_date, total_installments
    // Buscar parcelas pagas e restantes
    const loansWithCalculations = await Promise.all(data.map(async (installment) => {
      // Valores do banco installments
      const totalAmount = parseFloat(installment.total_amount || 0);
      const installmentAmount = parseFloat(installment.installment_amount || 0);
      const interestRate = parseFloat(installment.interest_rate || 0);
      const totalInstallments = parseInt(installment.total_installments || 0);
      
      // Buscar pagamentos relacionados ao installment na tabela installment_payments
      let paidInstallments = 0;
      try {
        // Buscar pagamentos por installment_id na tabela installment_payments
        const { data: installmentPayments, error: paymentsError } = await supabase
          .from('installment_payments')
          .select('installment_number, status, paid_date, paid_amount')
          .eq('installment_id', installment.id);
        
        if (paymentsError) {
          console.log(`⚠️  Erro ao buscar pagamentos do installment ${installment.id}:`, paymentsError.message);
        } else if (installmentPayments && installmentPayments.length > 0) {
          // Contar parcelas pagas: status = 'paid' OU paid_date IS NOT NULL OU paid_amount > 0
          paidInstallments = installmentPayments.filter(p => 
            p.status === 'paid' || 
            p.paid_date !== null || 
            (parseFloat(p.paid_amount || 0) > 0)
          ).length;
        }
      } catch (err) {
        console.log(`⚠️  Erro ao buscar pagamentos do installment ${installment.id}:`, err.message);
        paidInstallments = 0;
      }
      
      // Calcular parcelas restantes
      const remainingInstallments = Math.max(0, totalInstallments - paidInstallments);
      
      // Para installments, o valor restante é baseado nas parcelas restantes
      const remainingAmount = remainingInstallments * installmentAmount;
      
      // Calcular apenas para exibição visual
      const amountWithoutInterest = installmentAmount; // Valor da parcela
      const interest = 0; // Installments podem não ter juros separados
      
      // Transformar installment em formato de loan para compatibilidade
      return {
        id: installment.id,
        loan_id: installment.loan_id,
        client_id: installment.client_id,
        amount: installmentAmount,
        original_amount: installmentAmount,
        total_amount: totalAmount,
        installment_amount: installmentAmount,
        total_installments: totalInstallments,
        paid_installments: paidInstallments,
        remaining_installments: remainingInstallments,
        due_date: installment.first_due_date, // Usar first_due_date como due_date
        first_due_date: installment.first_due_date,
        interest_rate: interestRate,
        status: installment.status,
        notes: installment.notes,
        created_by: installment.created_by,
        created_at: installment.created_at,
        updated_at: installment.updated_at,
        clients: installment.clients,
        // Campos calculados
        originalAmount: installmentAmount,
        remainingAmount: remainingAmount,
        interest: interest,
        interestRate: interestRate,
        amountWithoutInterest: amountWithoutInterest,
        fine: 0,
        totalDue: remainingAmount,
        isInstallment: true // Flag para identificar que é da tabela installments
      };
    }));

    return loansWithCalculations;
  } catch (error) {
    console.error('Erro ao buscar parcelamentos:', error);
    throw error;
  }
}

/**
 * Busca empréstimos quitados da tabela paid_loans (para remarketing)
 * Busca paid_loans e clients separadamente (evita problemas de relação no Supabase)
 */
async function getPaidLoans(company = null) {
  try {
    const supabase = getSupabaseClient(company);

    // 1. Buscar paid_loans
    const { data: paidLoansData, error: paidError } = await supabase
      .from('paid_loans')
      .select('*');

    if (paidError) {
      console.error('Erro ao buscar paid_loans:', paidError);
      throw paidError;
    }

    if (!paidLoansData || paidLoansData.length === 0) {
      console.log('🔍 Remarketing: nenhum empréstimo quitado encontrado');
      return [];
    }

    // 2. Buscar clientes pelos client_id únicos
    const clientIds = [...new Set(paidLoansData.map((p) => p.client_id).filter(Boolean))];

    const { data: clientsData, error: clientsError } = await supabase
      .from('clients')
      .select('id, name, phone, email, cpf')
      .in('id', clientIds);

    if (clientsError) {
      console.error('Erro ao buscar clients:', clientsError);
      throw clientsError;
    }

    // 3. Criar mapa de clientes e mesclar
    const clientsMap = (clientsData || []).reduce((acc, c) => {
      acc[c.id] = c;
      return acc;
    }, {});

    const withClients = paidLoansData
      .map((pl) => ({
        ...pl,
        clients: clientsMap[pl.client_id] || null
      }))
      .filter((pl) => pl.clients && pl.clients.phone);

    console.log(`🔍 Remarketing: encontrados ${withClients.length} empréstimos quitados com telefone`);

    return withClients;
  } catch (error) {
    console.error('Erro ao buscar empréstimos quitados:', error);
    throw error;
  }
}

/**
 * Calcula o valor restante do empréstimo
 */
async function calculateRemainingAmount(loanId, company = null) {
  try {
    const supabase = getSupabaseClient(company);
    // Buscar o empréstimo
    const { data: loan, error: loanError } = await supabase
      .from('loans')
      .select('total_amount')
      .eq('id', loanId)
      .single();

    if (loanError) throw loanError;

    // Buscar todos os pagamentos
    const { data: payments, error: paymentsError } = await supabase
      .from('payments')
      .select('amount')
      .eq('loan_id', loanId);

    if (paymentsError) throw paymentsError;

    const totalPaid = payments.reduce((sum, payment) => sum + parseFloat(payment.amount), 0);
    const remaining = parseFloat(loan.total_amount) - totalPaid;

    return Math.max(0, remaining);
  } catch (error) {
    console.error('Erro ao calcular valor restante:', error);
    return 0;
  }
}

/**
 * Calcula os juros acumulados
 */
async function calculateInterest(loanId, loan, company = null) {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dueDate = new Date(loan.due_date);
    dueDate.setHours(0, 0, 0, 0);
    
    // Se ainda não venceu, não há juros adicionais
    if (dueDate >= today) {
      return 0;
    }

    // Calcular dias de atraso
    const daysOverdue = Math.floor((today - dueDate) / (1000 * 60 * 60 * 24));
    
    if (daysOverdue <= 0) {
      return 0;
    }
    
    // Obter valor restante
    const remainingAmount = await calculateRemainingAmount(loanId, company);
    
    if (remainingAmount <= 0) {
      return 0;
    }
    
    // Taxa de juros mensal convertida para diária
    // Assumindo que a taxa de juros é mensal
    const monthlyInterestRate = parseFloat(loan.interest_rate) / 100;
    const dailyInterestRate = monthlyInterestRate / 30; // Aproximação: 30 dias por mês
    
    // Juros simples sobre o valor restante pelos dias de atraso
    const interest = remainingAmount * dailyInterestRate * daysOverdue;
    
    return Math.max(0, Math.round(interest * 100) / 100); // Arredondar para 2 casas decimais
  } catch (error) {
    console.error('Erro ao calcular juros:', error);
    return 0;
  }
}

/**
 * Calcula a multa (R$ 50 por dia após vencimento)
 */
function calculateFine(loan, today) {
  const dueDate = new Date(loan.due_date);
  dueDate.setHours(0, 0, 0, 0);
  const todayDate = new Date(today);
  todayDate.setHours(0, 0, 0, 0);
  
  if (dueDate >= todayDate) {
    return 0;
  }

  const daysOverdue = Math.floor((todayDate - dueDate) / (1000 * 60 * 60 * 24));
  const finePerDay = 50;
  
  return Math.max(0, daysOverdue * finePerDay);
}

/**
 * Formata data para exibição
 */
function formatDate(dateString) {
  const date = new Date(dateString);
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

/**
 * Formata valor monetário
 */
function formatCurrency(value) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(value);
}

module.exports = {
  getOverdueLoans,
  getDueTodayLoans,
  getDueTomorrowLoans,
  getInstallmentLoans,
  getPaidLoans,
  calculateRemainingAmount,
  calculateInterest,
  calculateFine,
  formatDate,
  formatCurrency
};

