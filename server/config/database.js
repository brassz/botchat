const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Configuração dos bancos de dados para cada empresa
const databaseConfig = {
  franca: {
    url: process.env.SUPABASE_URL_FRANCA,
    key: process.env.SUPABASE_KEY_FRANCA
  },
  litoral: {
    url: process.env.SUPABASE_URL_LITORAL,
    key: process.env.SUPABASE_KEY_LITORAL
  },
  mogiana: {
    url: process.env.SUPABASE_URL_MOGIANA,
    key: process.env.SUPABASE_KEY_MOGIANA
  },
  imperatriz: {
    url: process.env.SUPABASE_URL_IMPERATRIZ,
    key: process.env.SUPABASE_KEY_IMPERATRIZ
  }
};

// Cache de clientes Supabase
const clients = {};

// Criar cliente mock para evitar erros
function createMockClient() {
  return {
    from: () => ({
      select: () => Promise.resolve({ data: [], error: { message: 'Supabase não configurado' } }),
      insert: () => Promise.resolve({ data: null, error: { message: 'Supabase não configurado' } }),
      update: () => Promise.resolve({ data: null, error: { message: 'Supabase não configurado' } }),
      delete: () => Promise.resolve({ data: null, error: { message: 'Supabase não configurado' } }),
      eq: function() { return this; },
      neq: function() { return this; },
      gt: function() { return this; },
      lt: function() { return this; },
      gte: function() { return this; },
      lte: function() { return this; },
      not: function() { return this; }
    })
  };
}

/**
 * Obtém o cliente Supabase para uma empresa específica
 * @param {string} companyKey - Chave da empresa (franca, litoral, mogiana, imperatriz)
 * @returns {object} Cliente Supabase
 */
function getSupabaseClient(companyKey) {
  if (!companyKey) {
    console.warn('⚠️  Nenhuma empresa especificada, usando cliente mock');
    return createMockClient();
  }

  // Se já existe no cache, retornar
  if (clients[companyKey]) {
    return clients[companyKey];
  }

  const config = databaseConfig[companyKey];
  
  if (!config || !config.url || !config.key) {
    console.warn(`⚠️  AVISO: Supabase não configurado para ${companyKey}`);
    console.warn(`⚠️  Configure SUPABASE_URL_${companyKey.toUpperCase()} e SUPABASE_KEY_${companyKey.toUpperCase()} no .env`);
    return createMockClient();
  }

  // Criar e cachear cliente
  try {
    clients[companyKey] = createClient(config.url, config.key);
    console.log(`✅ Cliente Supabase conectado para ${companyKey}`);
    return clients[companyKey];
  } catch (error) {
    console.error(`❌ Erro ao conectar Supabase para ${companyKey}:`, error.message);
    return createMockClient();
  }
}

// Verificar configurações na inicialização
const companies = ['franca', 'litoral', 'mogiana', 'imperatriz'];
let configuredCount = 0;

companies.forEach(company => {
  const config = databaseConfig[company];
  if (config && config.url && config.key) {
    configuredCount++;
  } else {
    console.warn(`⚠️  Banco de dados não configurado para ${company.toUpperCase()}`);
  }
});

if (configuredCount === 0) {
  console.warn('⚠️  NENHUM banco de dados configurado!');
  console.warn('⚠️  Configure as variáveis SUPABASE_URL_* e SUPABASE_KEY_* no .env');
} else {
  console.log(`✅ ${configuredCount} de ${companies.length} bancos de dados configurados`);
}

module.exports = {
  getSupabaseClient,
  // Manter compatibilidade com código antigo (usará o primeiro configurado)
  get default() {
    const firstConfigured = companies.find(c => {
      const config = databaseConfig[c];
      return config && config.url && config.key;
    });
    return firstConfigured ? getSupabaseClient(firstConfigured) : createMockClient();
  }
};

