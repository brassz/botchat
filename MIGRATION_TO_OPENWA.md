# 🔄 Migração de Venom para open-wa

## Mudanças Realizadas

### 1. Dependências

**Removido:**
- `venom-bot`

**Adicionado:**
- `@open-wa/wa-automate`

**Para instalar:**
```bash
npm install
```

### 2. Arquivos Modificados

#### Backend
- ✅ `server/services/venomService.js` → **DELETADO**
- ✅ `server/services/whatsappService.js` → **CRIADO** (novo serviço usando open-wa)
- ✅ `server/index.js` → Atualizado para usar `whatsappService`
- ✅ `server/services/queueService.js` → Atualizado para usar `whatsappService`

#### Frontend
- ✅ `client/src/App.jsx` → Atualizado (venomStatus → whatsappStatus)
- ✅ `client/src/components/Dashboard.jsx` → Atualizado (venomStatus → whatsappStatus)

#### Rotas da API
- ✅ `/api/venom/init` → `/api/whatsapp/init`
- ✅ `/api/venom/status` → `/api/whatsapp/status`
- ✅ `/api/whatsapp/qrcode` → **NOVA ROTA** (obter QR Code)

### 3. Estrutura de Pastas

**Antes:**
```
botchat/
└── venom-session/    # Sessão do Venom
```

**Agora:**
```
botchat/
└── whatsapp-session/  # Sessão do open-wa
```

### 4. Variáveis de Ambiente

**Antes:**
```env
VENOM_SESSION_NAME=botchat-session
```

**Agora:**
```env
WHATSAPP_SESSION_NAME=botchat-session
```

### 5. Documentação

- ✅ `VENOM_SETUP.md` → **DELETADO**
- ✅ `WHATSAPP_SETUP.md` → **CRIADO**
- ✅ `README.md` → Atualizado
- ✅ `env.example` → Atualizado
- ✅ `.gitignore` → Atualizado

## Como Migrar

### Passo 1: Instalar Nova Dependência

```bash
npm install
```

Isso instalará o `@open-wa/wa-automate` e removerá o `venom-bot`.

### Passo 2: Limpar Sessão Antiga (Opcional)

Se você tinha uma sessão do Venom, pode deletar:

```bash
# Windows
rmdir /s venom-session

# Linux/Mac
rm -rf venom-session
```

### Passo 3: Atualizar .env (Opcional)

Se você tinha `VENOM_SESSION_NAME` no `.env`, pode mudar para:

```env
WHATSAPP_SESSION_NAME=botchat-session
```

Mas não é obrigatório - o sistema funciona sem isso.

### Passo 4: Reiniciar o Sistema

```bash
npm run dev
```

### Passo 5: Conectar WhatsApp

1. O QR Code aparecerá no terminal
2. Escaneie com seu WhatsApp
3. A sessão será salva automaticamente

## Diferenças Principais

### Venom (Antigo)
- Biblioteca mais antiga
- Mais problemas de conexão
- Sessão menos estável

### open-wa (Novo)
- ✅ Biblioteca mais atualizada e mantida
- ✅ Melhor suporte a multi-device
- ✅ Sessão salva automaticamente (LocalAuth)
- ✅ QR Code mais confiável
- ✅ Melhor tratamento de erros
- ✅ Mais estável

## Compatibilidade

- ✅ Todas as funcionalidades anteriores são mantidas
- ✅ Mesma API de envio de mensagens
- ✅ Mesmo formato de números de telefone
- ✅ Mesma lógica de fila e delay

## Troubleshooting

Se encontrar problemas após a migração:

1. **Delete a pasta de sessão antiga:**
   ```bash
   rm -rf whatsapp-session
   ```

2. **Reinstale as dependências:**
   ```bash
   npm install
   ```

3. **Verifique os logs do servidor**

4. **Consulte `WHATSAPP_SETUP.md`**

## Suporte

Para mais informações sobre o open-wa:
- Documentação: https://open-wa.github.io/wa-automate-docs/
- GitHub: https://github.com/open-wa/wa-automate-nodejs

