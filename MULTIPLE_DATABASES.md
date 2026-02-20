# 🗄️ Sistema de Múltiplos Bancos de Dados

## Visão Geral

O sistema foi projetado para trabalhar com **4 bancos de dados separados**, um para cada empresa:

1. **FRANCA** - Banco de dados próprio
2. **LITORAL** - Banco de dados próprio
3. **MOGIANA** - Banco de dados próprio
4. **IMPERATRIZ** - Banco de dados próprio

## Como Funciona

### 1. Configuração no .env

Cada empresa precisa de suas próprias credenciais do Supabase:

```env
# FRANCA
SUPABASE_URL_FRANCA=https://xxxxx.supabase.co
SUPABASE_KEY_FRANCA=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# LITORAL
SUPABASE_URL_LITORAL=https://yyyyy.supabase.co
SUPABASE_KEY_LITORAL=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# MOGIANA
SUPABASE_URL_MOGIANA=https://zzzzz.supabase.co
SUPABASE_KEY_MOGIANA=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# IMPERATRIZ
SUPABASE_URL_IMPERATRIZ=https://wwwww.supabase.co
SUPABASE_KEY_IMPERATRIZ=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### 2. Setup dos Bancos de Dados

Para cada empresa, você precisa:

1. Criar um projeto no Supabase (ou usar um existente)
2. Executar o script SQL fornecido no SQL Editor
3. Adicionar as credenciais no arquivo `.env`

### 3. Funcionamento no Sistema

Quando você seleciona uma empresa no painel:

1. O sistema identifica qual empresa foi selecionada
2. Conecta automaticamente ao banco de dados correto
3. Busca apenas os empréstimos daquela empresa
4. Envia mensagens com as informações de PIX da empresa

### 4. Código Técnico

O sistema usa um sistema de cache de clientes Supabase:

```javascript
// Cada empresa tem seu próprio cliente
const supabase = getSupabaseClient('franca');  // Para FRANCA
const supabase = getSupabaseClient('litoral'); // Para LITORAL
// etc...
```

## Vantagens

✅ **Isolamento de dados**: Cada empresa tem seus dados separados
✅ **Segurança**: Credenciais e acessos independentes
✅ **Escalabilidade**: Fácil adicionar novas empresas
✅ **Manutenção**: Problemas em uma empresa não afetam as outras

## Verificação

O sistema mostra no console ao iniciar:

```
✅ 4 de 4 bancos de dados configurados
```

Ou se algum estiver faltando:

```
⚠️ Banco de dados não configurado para FRANCA
✅ 3 de 4 bancos de dados configurados
```

## Troubleshooting

### Erro: "Supabase não configurado para [empresa]"

**Solução:** Adicione as credenciais da empresa no `.env`:
```env
SUPABASE_URL_[EMPRESA]=...
SUPABASE_KEY_[EMPRESA]=...
```

### Erro: "Nenhum banco de dados configurado"

**Solução:** Verifique se pelo menos uma empresa está configurada no `.env`

### Dados não aparecem

**Verifique:**
1. A empresa está selecionada no painel?
2. As credenciais estão corretas no `.env`?
3. O banco de dados tem dados?
4. O script SQL foi executado?

