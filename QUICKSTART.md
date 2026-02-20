# 🚀 Guia Rápido de Início

## Passo a Passo Rápido

### 1. Instalar Dependências

```bash
# Na raiz do projeto
npm install

# No diretório client
cd client
npm install
cd ..
```

### 2. Configurar Variáveis de Ambiente

Crie um arquivo `.env` na raiz do projeto:

```env
SUPABASE_URL=https://seu-projeto.supabase.co
SUPABASE_KEY=sua_chave_anonima_aqui
PORT=3001
NODE_ENV=development
VENOM_SESSION_NAME=botchat-session
```

### 3. Configurar Banco de Dados

1. Acesse o Supabase Dashboard
2. Vá em SQL Editor
3. Cole o script SQL completo fornecido
4. Execute o script

### 4. Iniciar o Sistema

```bash
npm run dev
```

Isso iniciará:
- ✅ Backend na porta 3001
- ✅ Frontend na porta 3000

### 5. Conectar WhatsApp

1. Ao iniciar, o servidor tentará conectar automaticamente
2. Um QR Code aparecerá no terminal
3. Abra o WhatsApp no celular
4. Vá em Configurações > Aparelhos conectados > Conectar um aparelho
5. Escaneie o QR Code do terminal
6. Aguarde a confirmação

### 6. Usar o Painel

1. Acesse: http://localhost:3000
2. Selecione a empresa (FRANCA, MOGIANA, LITORAL ou IMPERATRIZ)
3. Filtre os empréstimos (Vencidos, Vencem Hoje, Parcelamentos)
4. Selecione os empréstimos que deseja enviar
5. Clique em "Enviar"
6. As mensagens serão enviadas automaticamente com delay de 7 minutos

## ⚠️ Problemas Comuns

### QR Code não aparece
- Verifique se o Chrome/Chromium está instalado
- Tente reiniciar o servidor
- Verifique os logs do terminal

### Erro ao buscar empréstimos
- Verifique as credenciais do Supabase
- Confirme que as tabelas foram criadas
- Verifique se há dados no banco

### Mensagens não enviam
- Verifique se o WhatsApp está conectado (indicador no topo)
- Confirme que os números estão no formato correto
- Verifique os logs do servidor

## 📞 Suporte

Para mais detalhes, consulte o README.md completo.

