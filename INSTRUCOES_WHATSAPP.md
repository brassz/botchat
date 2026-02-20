# 📱 Como Conectar o WhatsApp no Executável OmniBot

## Passo a Passo para Conectar

### 1. Execute o Executável
- Execute o arquivo `OmniBot.exe` (ou `OmniBot Setup` se instalou)
- A janela do aplicativo abrirá automaticamente

### 2. Configure o Arquivo .env
Antes de conectar o WhatsApp, você precisa configurar as credenciais do Supabase:

1. Copie o arquivo `env.example` para `.env` na mesma pasta do executável
2. Abra o arquivo `.env` com um editor de texto
3. Preencha as credenciais do Supabase para cada empresa:
   ```
   SUPABASE_URL_FRANCA=seu_url_aqui
   SUPABASE_KEY_FRANCA=sua_chave_aqui
   SUPABASE_URL_LITORAL=seu_url_aqui
   SUPABASE_KEY_LITORAL=sua_chave_aqui
   SUPABASE_URL_MOGIANA=seu_url_aqui
   SUPABASE_KEY_MOGIANA=sua_chave_aqui
   SUPABASE_URL_IMPERATRIZ=seu_url_aqui
   SUPABASE_KEY_IMPERATRIZ=sua_chave_aqui
   ```
4. Salve o arquivo

### 3. Reinicie o Executável
- Feche o aplicativo completamente
- Execute novamente o `OmniBot.exe`

### 4. Conecte o WhatsApp

1. **Acesse a aba "📱 QRCODE"**
   - No painel principal, clique na aba "📱 QRCODE" no topo

2. **Inicialize o WhatsApp**
   - Se não aparecer o QR Code automaticamente, clique no botão **"Inicializar WhatsApp"**
   - Aguarde alguns segundos enquanto o sistema gera o QR Code

3. **Escaneie o QR Code**
   - Abra o WhatsApp no seu celular
   - Vá em **Configurações** → **Aparelhos conectados**
   - Toque em **Conectar um aparelho**
   - Escaneie o QR Code que aparece na tela do aplicativo

4. **Aguarde a Conexão**
   - Após escanear, o sistema detectará automaticamente a conexão
   - Você verá a mensagem "✅ WhatsApp Conectado!"
   - O QR Code desaparecerá e o sistema estará pronto para enviar mensagens

## ✅ Verificação de Conexão

Após conectar, você verá:
- Status: **"✅ WhatsApp Conectado!"** na aba QRCODE
- Botões de envio habilitados na aba "💰 Cobrança"
- Sistema pronto para enviar mensagens automaticamente

## 🔄 Se o QR Code Expirar

Se o QR Code expirar ou não funcionar:

1. Clique no botão **"Atualizar QR Code"** na aba QRCODE
2. Ou clique em **"Reinicializar"** para gerar um novo QR Code
3. Escaneie o novo código com seu WhatsApp

## 🔌 Desconectar o WhatsApp

Se precisar desconectar:

1. Vá para a aba "📱 QRCODE"
2. Clique no botão **"Desconectar WhatsApp"**
3. Um novo QR Code será gerado automaticamente
4. Escaneie novamente para reconectar

## ⚠️ Importante

- **Mantenha o aplicativo aberto** enquanto usar o WhatsApp
- A sessão do WhatsApp é salva na pasta `whatsapp-session/` (criada automaticamente)
- Se fechar o aplicativo, pode precisar escanear o QR Code novamente na próxima vez
- Certifique-se de ter **internet ativa** para conectar o WhatsApp

## 🆘 Problemas Comuns

### QR Code não aparece
- Verifique se o arquivo `.env` está configurado corretamente
- Clique em "Inicializar WhatsApp" manualmente
- Aguarde alguns segundos (pode levar até 30 segundos)

### WhatsApp não conecta após escanear
- Aguarde alguns segundos (a conexão pode demorar)
- Tente desconectar e reconectar
- Verifique sua conexão com a internet

### Erro ao inicializar
- Verifique se as credenciais do Supabase estão corretas no `.env`
- Certifique-se de que o arquivo `.env` está na mesma pasta do executável
- Reinicie o aplicativo

## 📞 Suporte

Se tiver problemas, verifique:
1. Arquivo `.env` configurado corretamente
2. Conexão com internet ativa
3. WhatsApp atualizado no celular
4. Firewall/antivírus não bloqueando o aplicativo

