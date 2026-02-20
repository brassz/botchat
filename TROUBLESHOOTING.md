# 🔧 Solução de Problemas

## Erro: 'vite' não é reconhecido

**Problema:** O Vite não está instalado no diretório client.

**Solução:**
```bash
cd client
npm install
cd ..
```

Ou execute o script de instalação:
```bash
# Windows
install.bat

# Linux/Mac
npm run install-all
```

## Erro: SUPABASE_URL e SUPABASE_KEY devem estar configurados

**Problema:** O arquivo `.env` não existe ou não tem as variáveis necessárias.

**Solução:**
1. Crie um arquivo `.env` na raiz do projeto
2. Copie o conteúdo de `env.example`
3. Preencha com as credenciais do Supabase de **cada empresa**:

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

**Onde encontrar as credenciais:**
Para cada empresa:
- Acesse https://supabase.com/dashboard
- Selecione o projeto da empresa específica
- Vá em Settings > API
- Copie a "Project URL" → SUPABASE_URL_[EMPRESA]
- Copie a "anon public" key → SUPABASE_KEY_[EMPRESA]

## Erro: Cannot find module

**Problema:** Dependências não instaladas.

**Solução:**
```bash
# Instalar tudo
npm run install-all

# Ou manualmente
npm install
cd client && npm install && cd ..
```

## Erro: Porta já em uso

**Problema:** A porta 3001 ou 3000 já está sendo usada.

**Solução:**
1. Feche outros processos usando essas portas
2. Ou altere a porta no `.env`:
```env
PORT=3002
```

E no `client/vite.config.js`:
```js
server: {
  port: 3001, // Mude para outra porta
}
```

## Venom não conecta

**Problema:** WhatsApp não consegue conectar.

**Soluções:**
1. Verifique se o Chrome/Chromium está instalado
2. Tente reinicializar o Venom via botão no painel
3. Verifique os logs do servidor para ver o QR Code
4. Certifique-se de que o WhatsApp Web está funcionando

## Mensagens não são enviadas

**Problema:** Mensagens ficam na fila mas não são enviadas.

**Verificações:**
1. ✅ Venom está conectado? (verifique o indicador no topo do painel)
2. ✅ Números de telefone estão no formato correto? (com DDD, ex: 11999999999)
3. ✅ Verifique os logs do servidor para erros específicos
4. ✅ O WhatsApp não está bloqueado? (tente enviar manualmente primeiro)

## Erro ao buscar empréstimos

**Problema:** Não consegue buscar dados do Supabase.

**Verificações:**
1. ✅ Credenciais do Supabase da empresa selecionada estão corretas no `.env`?
2. ✅ As tabelas foram criadas no banco de dados da empresa?
3. ✅ Há dados nas tabelas do banco da empresa?
4. ✅ A conexão com o Supabase da empresa está funcionando?
5. ✅ Você selecionou a empresa correta no painel?

**IMPORTANTE:** Cada empresa tem seu próprio banco de dados! Certifique-se de que:
- As credenciais de todas as 4 empresas estão no `.env`
- O script SQL foi executado em cada um dos 4 bancos de dados
- Você está selecionando a empresa correta no painel

**Teste a conexão:**
```bash
# No terminal do servidor, você verá avisos se algum Supabase não estiver configurado
# Exemplo: "⚠️ Banco de dados não configurado para FRANCA"
```

## Problemas comuns do Windows

### PowerShell não reconhece comandos
Use o CMD ou Git Bash ao invés do PowerShell.

### Erro de permissão
Execute o terminal como Administrador.

### Node_modules não instala
```bash
# Limpar cache e reinstalar
npm cache clean --force
rm -rf node_modules
rm -rf client/node_modules
npm install
cd client && npm install && cd ..
```

## Ainda com problemas?

1. Verifique os logs do servidor (terminal onde roda `npm run server`)
2. Verifique o console do navegador (F12)
3. Verifique se todas as dependências foram instaladas
4. Certifique-se de que o arquivo `.env` existe e está correto

