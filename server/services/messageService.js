const companies = require('../config/companies');
const { formatDate } = require('./loanService');

/**
 * Gera a mensagem de cobrança formatada
 */
function generateMessage(loan, companyKey) {
  const company = companies[companyKey];
  if (!company) {
    throw new Error(`Empresa ${companyKey} não encontrada`);
  }

  const client = loan.clients;
  const dueDate = formatDate(loan.due_date);

  // Formatar valores sem símbolo de moeda para o formato solicitado
  // Campos do banco: original_amount/amount (sem juros), total_amount (com juros)
  const originalAmount = parseFloat(loan.original_amount || loan.amount || 0);
  const totalAmount = parseFloat(loan.total_amount || 0);
  const interestAmount = totalAmount - originalAmount; // Juros = total_amount - original_amount
  
  const capitalValue = originalAmount.toFixed(2).replace('.', ',');
  const interestValue = interestAmount.toFixed(2).replace('.', ',');
  const fineValue = (loan.fine || 0).toFixed(2).replace('.', ',');
  const totalValue = totalAmount.toFixed(2).replace('.', ',');

  const message = `🔴 *COBRANÇA – ${company.name}*

📅 *Venc.: ${dueDate}*
Cliente: ${client.name}
Valor: R$ ${totalValue} (Cap.: ${capitalValue} • Juros: ${interestValue} • Multa: ${fineValue})

💳 *PIX – ${company.pixBank}*
Titular: ${company.pixName}
Chave: ${company.pixKey}

⚠️ Após vencimento: multa diária R$ 50. Enviar comprovante (obrigatório se pago em outra titularidade).
*Salve este é o contato oficial da empresa. Qualquer dúvida, entre em contato.*`;

  return message;
}

/**
 * Gera mensagem de lembrete - empréstimo que vence amanhã
 * Texto formatado com PIX, deixando claro que é apenas um lembrete
 */
function generateReminderMessage(loan, companyKey) {
  const company = companies[companyKey];
  if (!company) {
    throw new Error(`Empresa ${companyKey} não encontrada`);
  }

  const client = loan.clients;
  const dueDate = formatDate(loan.due_date);
  const originalAmount = parseFloat(loan.original_amount || loan.amount || 0);
  const totalAmount = parseFloat(loan.total_amount || loan.amount || 0);
  const interestAmount = totalAmount - originalAmount;
  const totalValue = totalAmount.toFixed(2).replace('.', ',');
  const interestValue = interestAmount.toFixed(2).replace('.', ',');

  const message = `🔔 *LEMBRETE – ${company.name}*

Olá, ${client.name}!

Este é um *lembrete amigável* de que seu empréstimo vence *amanhã* (${dueDate}).

📅 *Data de vencimento:* ${dueDate}
💵 *Valor total:* R$ ${totalValue}
📊 *Juros:* R$ ${interestValue}
💳 *Pagamento mínimo:* R$ ${interestValue}

💳 *PIX para pagamento*
• Banco: ${company.pixBank}
• Titular: ${company.pixName}
• Chave: ${company.pixKey}

_Esta mensagem é apenas um lembrete. Não é uma cobrança._
_Realize o pagamento até amanhã para evitar multas._

*Salve este contato oficial da empresa. Qualquer dúvida, entre em contato.*`;

  return message;
}

/**
 * Mensagem fixa de remarketing para clientes quitados
 */
const REMARKETING_MESSAGE = `🚨 NOVIXCRED LIBEROU CRÉDITO ESPECIAL PRA VOCÊ! 🚨

Você já foi nosso cliente e, por isso, pode ter um valor pré-liberado com condições diferenciadas neste momento.

🔥 Aprovação rápida
🔥 Pouca burocracia
🔥 Dinheiro na conta em pouco tempo

Se precisa de dinheiro para resolver pendências, investir ou simplesmente ter mais tranquilidade, essa é a hora de aproveitar.

👉 Chama agora e consulte seu limite — pode ser liberado hoje mesmo.
NOVIXCRED | Seu crédito, na hora certa.`;

function generateRemarketingMessage() {
  return REMARKETING_MESSAGE;
}

module.exports = {
  generateMessage,
  generateReminderMessage,
  generateRemarketingMessage
};

