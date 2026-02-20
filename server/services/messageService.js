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

module.exports = {
  generateMessage
};

