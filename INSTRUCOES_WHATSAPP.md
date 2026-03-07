# 📱 Como Conectar o WhatsApp no OmniBot

O OmniBot suporta três provedores (configure no .env):

- **webjs** (padrão): whatsapp-web.js – QR Code funciona direto no painel, sem serviços externos
- **wppconnect**: WPPConnect (requer @wppconnect-team/wppconnect)
- **evolution**: Evolution API (requer Docker com PostgreSQL + Redis)

## Provedor webjs (padrão, recomendado)

Com `WHATSAPP_PROVIDER=webjs` no .env (ou sem definir, pois é o padrão):

1. Execute `npm install` (instala whatsapp-web.js e dependências)
2. Abra a aba QRCODE no painel
3. Clique em "Inicializar WhatsApp"
4. Escaneie o QR Code com seu WhatsApp

Não requer Docker nem Evolution API. A sessão fica salva em `whatsapp-session/wwebjs_auth`.

---

## Provedor wppconnect

Com `WHATSAPP_PROVIDER=wppconnect` no .env:

1. Instale o pacote: `@wppconnect-team/wppconnect`
2. Abra a aba QRCODE
3. Clique em "Inicializar WhatsApp"
4. Escaneie o QR Code

---

## Provedor Evolution API

Você precisa ter a Evolution API rodando antes de usar.

### Opção 1: Docker Compose (recomendado)

A Evolution API precisa de PostgreSQL e Redis:

```bash
docker compose -f docker-compose.evolution.yml up -d
```

### Opção 2: Instalação manual

Siga a documentação oficial: https://doc.evolution-api.com/

## Configuração no .env (Evolution)

```
WHATSAPP_PROVIDER=evolution
EVOLUTION_API_URL=http://localhost:3000
EVOLUTION_API_KEY=omnibot-evolution-key
EVOLUTION_INSTANCE_NAME=omnibot
```

## Passo a Passo (webjs)

### 1. Execute o OmniBot
- Inicie o servidor ou executável

### 2. Acesse a aba "📱 QRCODE"

### 3. Clique em "Inicializar WhatsApp"

### 4. Escaneie o QR Code
- Abra o WhatsApp no celular
- **Configurações** → **Aparelhos conectados** → **Conectar um aparelho**
- Escaneie o QR Code do painel

### 5. Pronto!
- O status mostrará "✅ WhatsApp Conectado!"

## Desconectar

1. Aba "📱 QRCODE"
2. Clique em **"Desconectar WhatsApp"**
3. Um novo QR será gerado para reconectar

## Problemas Comuns (webjs)

### QR Code não aparece
- Clique em "Inicializar WhatsApp"
- Aguarde alguns segundos (o navegador headless precisa iniciar)
- Verifique os logs do servidor

### "WhatsApp não conectado"
- Certifique-se de ter escaneado o QR
- Tente "Desconectar" e gerar novo QR
