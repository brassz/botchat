# 🔧 Configuração Inicial

## Passo 1: Instalar Dependências

Execute este comando na raiz do projeto:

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

## Passo 2: Criar arquivo .env

Crie um arquivo chamado `.env` na raiz do projeto (mesmo nível do package.json) com o seguinte conteúdo:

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

**Onde encontrar as credenciais do Supabase:**
Para cada empresa:
1. Acesse https://supabase.com
2. Vá no projeto da empresa específica
3. Settings > API
4. Copie a "Project URL" para SUPABASE_URL_[EMPRESA]
5. Copie a "anon public" key para SUPABASE_KEY_[EMPRESA]

## Passo 3: Configurar Bancos de Dados

**IMPORTANTE:** Cada empresa tem seu próprio banco de dados!

Para cada uma das 4 empresas (FRANCA, LITORAL, MOGIANA, IMPERATRIZ):

1. Acesse o Supabase Dashboard do projeto da empresa
2. Vá em SQL Editor
3. Cole o script SQL completo fornecido
4. Execute o script
5. Repita para as outras 3 empresas

## Passo 4: Iniciar o Sistema

```bash
npm run dev
```

O sistema iniciará:
- Backend na porta 3001
- Frontend na porta 3000

## ⚠️ Se o Vite não for encontrado

Se você ver o erro `'vite' não é reconhecido`, execute:

```bash
cd client
npm install
cd ..
```

Depois tente novamente `npm run dev`.

