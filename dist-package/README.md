# 🤖 OmniBot - Painel de Cobrança Automatizada

Sistema completo de envio automatizado de mensagens de cobrança via WhatsApp usando open-wa (@open-wa/wa-automate), integrado com Supabase.

## 🚀 Funcionalidades

- ✅ Busca automática de empréstimos vencidos, que vencem hoje e parcelamentos
- ✅ Cálculo automático de valores restantes, juros e multas
- ✅ Sistema de fila com delay configurável (7 minutos por padrão)
- ✅ Painel moderno com gráficos e estatísticas em tempo real
- ✅ Suporte para 4 empresas: FRANCA, MOGIANA, LITORAL e IMPERATRIZ
- ✅ Log de mensagens enviadas em tempo real
- ✅ Interface responsiva com animações

## 📋 Pré-requisitos

- Node.js 18+ instalado
- Conta no Supabase com banco de dados configurado
- WhatsApp (para autenticação via QR Code)
- Google Chrome instalado (usado pelo open-wa)

## 🔧 Instalação Rápida

### Opção 1: Script Automatizado (Windows)

Execute o arquivo `install.bat` que instalará todas as dependências automaticamente.

### Opção 2: Manual

#### 1. Instale todas as dependências

```bash
npm run install-all
```

Ou manualmente:

```bash
# Instalar dependências do servidor
npm install

# Instalar dependências do cliente
cd client
npm install
cd ..
```

#### 2. Configure as variáveis de ambiente

Crie um arquivo `.env` na raiz do projeto (copie de `env.example`):

```env
# Cada empresa tem seu próprio banco de dados!
SUPABASE_URL_FRANCA=https://seu-projeto-franca.supabase.co
SUPABASE_KEY_FRANCA=sua_chave_anonima_franca

SUPABASE_URL_LITORAL=https://seu-projeto-litoral.supabase.co
SUPABASE_KEY_LITORAL=sua_chave_anonima_litoral

SUPABASE_URL_MOGIANA=https://seu-projeto-mogiana.supabase.co
SUPABASE_KEY_MOGIANA=sua_chave_anonima_mogiana

SUPABASE_URL_IMPERATRIZ=https://seu-projeto-imperatriz.supabase.co
SUPABASE_KEY_IMPERATRIZ=sua_chave_anonima_imperatriz

PORT=3001
NODE_ENV=development
VENOM_SESSION_NAME=botchat-session
```

### 5. Configure os bancos de dados

**IMPORTANTE:** Cada empresa tem seu próprio banco de dados no Supabase!

Para cada uma das 4 empresas:
1. Acesse o Supabase Dashboard do projeto da empresa
2. Vá em SQL Editor
3. Cole o script SQL completo fornecido
4. Execute o script
5. Repita para as outras empresas

Veja mais detalhes em `MULTIPLE_DATABASES.md`

## 🎯 Como Usar

### Iniciar o servidor

```bash
npm run dev
```

Isso iniciará:
- Backend na porta 3001
- Frontend na porta 3000

### Acessar o painel

Abra seu navegador em: `http://localhost:3000`

### Primeira vez - Autenticação WhatsApp

1. Ao iniciar o servidor, o WhatsApp (open-wa) tentará conectar automaticamente
2. Um QR Code será exibido no terminal do servidor
3. Escaneie o QR Code com seu WhatsApp (Configurações > Aparelhos conectados > Conectar um aparelho)
4. Aguarde a confirmação de conexão

### Enviar mensagens de cobrança

1. **Selecione a empresa** no dropdown no topo do painel
2. **Filtre os empréstimos** (Todos, Vencidos, Vencem Hoje, Parcelamentos)
3. **Selecione os empréstimos** que deseja enviar (ou selecione todos)
4. **Clique em "Enviar"**
5. As mensagens serão adicionadas à fila e enviadas automaticamente com delay de 7 minutos entre cada uma

## 📊 Estrutura do Projeto

```
botchat/
├── server/
│   ├── config/
│   │   ├── companies.js      # Configuração das empresas
│   │   └── database.js        # Configuração Supabase
│   ├── services/
│   │   ├── loanService.js     # Lógica de empréstimos
│   │   ├── messageService.js # Geração de mensagens
│   │   ├── whatsappService.js   # Integração WhatsApp (open-wa)
│   │   └── queueService.js   # Sistema de fila
│   └── index.js              # Servidor Express
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Dashboard.jsx
│   │   │   ├── CompanySelector.jsx
│   │   │   ├── LoanList.jsx
│   │   │   ├── StatsCards.jsx
│   │   │   ├── MessageChart.jsx
│   │   │   ├── QueueStatus.jsx
│   │   │   ├── MessageLog.jsx
│   │   │   └── AnimatedBackground.jsx
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── package.json
└── package.json
```

## 🔐 Configuração das Empresas

As empresas estão configuradas em `server/config/companies.js`:

- **FRANCA**: FRANCACRED - XPCRED
- **MOGIANA**: MOGIANA CRED
- **LITORAL**: LITORAL CRED
- **IMPERATRIZ**: IMPERATRIZ CRED

**IMPORTANTE:** Cada empresa possui:
- ✅ Seu próprio banco de dados no Supabase
- ✅ Suas próprias informações de PIX (incluídas automaticamente nas mensagens)
- ✅ Credenciais separadas no arquivo `.env`

Quando você seleciona uma empresa no painel, o sistema automaticamente:
1. Conecta ao banco de dados correto da empresa
2. Busca os empréstimos daquela empresa
3. Envia mensagens com as informações de PIX da empresa selecionada

## 📱 Formato da Mensagem

As mensagens são geradas automaticamente no formato:

```
🔴 *COBRANÇA – [NOME DA EMPRESA]*

📅 *Venc.: [DATA]*
👤 Cliente: [NOME]
💰 Valor: [TOTAL] (Cap.: [CAPITAL] • Juros: [JUROS] • Multa: [MULTA])

💳 *PIX – [BANCO]*
👤 Titular: [TITULAR]
🔑 Chave: [CHAVE PIX]

⚠️ Após vencimento: multa diária R$ 50. Enviar comprovante (obrigatório se pago em outra titularidade).

*Salve este é o contato oficial da empresa. Qualquer dúvida, entre em contato.*
```

## 🛠️ Scripts Disponíveis

- `npm run dev` - Inicia servidor e cliente em modo desenvolvimento
- `npm run server` - Inicia apenas o servidor
- `npm run client` - Inicia apenas o cliente
- `npm run install-all` - Instala dependências do servidor e cliente

## ⚠️ Observações Importantes

1. **Delay entre mensagens**: Por padrão, há um delay de 7 minutos entre cada mensagem para evitar bloqueios do WhatsApp
2. **Conexão WhatsApp**: Mantenha o WhatsApp Web conectado. A sessão é salva automaticamente após a primeira conexão
3. **Banco de dados**: Certifique-se de que o Supabase está configurado corretamente com as tabelas necessárias
4. **Números de telefone**: Os números devem estar no formato brasileiro (com DDD)

## 🐛 Troubleshooting

### ❌ Erro: 'vite' não é reconhecido

**Solução:** As dependências do cliente não foram instaladas. Execute:
```bash
cd client
npm install
cd ..
```

### ❌ Erro: SUPABASE_URL e SUPABASE_KEY devem estar configurados

**Solução:** Crie o arquivo `.env` na raiz do projeto com suas credenciais do Supabase. Veja o arquivo `env.example` como referência.

### ❌ WhatsApp não conecta
- Verifique se o WhatsApp está funcionando
- Tente reinicializar o WhatsApp via botão no painel
- Verifique os logs do servidor para ver o QR Code
- Certifique-se de que o Chrome está instalado
- Consulte `WHATSAPP_SETUP.md` para mais detalhes

### ❌ Erro ao buscar empréstimos
- Verifique as credenciais do Supabase no `.env`
- Confirme que as tabelas foram criadas no banco de dados
- Verifique os logs do servidor para mais detalhes
- O sistema mostrará avisos se o Supabase não estiver configurado

### ❌ Mensagens não são enviadas
- Verifique se o WhatsApp está conectado (indicador no topo do painel)
- Confirme que os números de telefone estão no formato correto (com DDD)
- Verifique os logs do servidor
- Consulte `WHATSAPP_SETUP.md` para troubleshooting

**Para mais detalhes, consulte o arquivo `TROUBLESHOOTING.md`**

## 📝 Licença

Este projeto é de uso interno.

## 👨‍💻 Desenvolvido com

- Node.js + Express
- React + Vite
- @open-wa/wa-automate (open-wa)
- Supabase
- Socket.IO
- Tailwind CSS
- Recharts

