# OmniBot - Executavel

## Como usar:

1. Execute o arquivo OmniBot.exe
2. O sistema abrira automaticamente no navegador em http://localhost:3001
3. Configure o arquivo .env com suas credenciais do Supabase
   - Copie o arquivo env.example para .env
   - Preencha as credenciais das 4 empresas: FRANCA, LITORAL, MOGIANA, IMPERATRIZ

## Requisitos:

- Windows 10 ou superior
- Conexao com internet
- Credenciais do Supabase configuradas

## Notas Importantes:

- O WhatsApp precisa ser conectado atraves do QR Code na aba "QRCODE"
- A sessao do WhatsApp sera salva na pasta whatsapp-session (criada automaticamente)
- Para desconectar, use o botao na aba QRCODE
- O executavel e standalone - nao precisa de Node.js instalado

## Distribuicao:

Voce pode compartilhar toda a pasta dist-package com outras pessoas.
Elas precisarao apenas configurar o arquivo .env com as credenciais do Supabase.
