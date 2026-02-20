# 📱 Configuração do WhatsApp (open-wa)

## Sobre o open-wa

O sistema agora usa `@open-wa/wa-automate` ao invés do Venom. O open-wa é uma biblioteca mais estável e atualizada para automação do WhatsApp.

## Primeira Configuração

### 1. Instalar Dependências

```bash
npm install
```

Isso instalará o `@open-wa/wa-automate` automaticamente.

### 2. Inicializar o WhatsApp

Ao iniciar o servidor, o WhatsApp será inicializado automaticamente. Se não estiver conectado:

**Opção A:** Via Painel Web
- Acesse `http://localhost:3000`
- Clique no botão "Inicializar WhatsApp" no topo da página

**Opção B:** Via API
```bash
POST http://localhost:3001/api/whatsapp/init
```

**Opção C:** Aguardar QR Code no Terminal
- O QR Code aparecerá automaticamente no terminal
- Escaneie com seu WhatsApp

### 3. Escanear QR Code

Quando o QR Code aparecer no terminal:

1. Abra o WhatsApp no celular
2. Vá em **Configurações > Aparelhos conectados > Conectar um aparelho**
3. Escaneie o QR Code que apareceu no terminal
4. Aguarde a confirmação de conexão

## Funcionalidades

### Verificar Status

```bash
GET http://localhost:3001/api/whatsapp/status
```

Retorna `{ connected: true/false }`

### Obter QR Code

```bash
GET http://localhost:3001/api/whatsapp/qrcode
```

Retorna o QR Code em formato texto (se disponível)

### Enviar Mensagem de Teste

```bash
POST http://localhost:3001/api/test/send
Content-Type: application/json

{
  "phoneNumber": "11999999999",
  "message": "Mensagem de teste"
}
```

## Troubleshooting

### "Was disconnected!" ou "not authenticated"

**Solução:**
1. Pare o servidor (Ctrl+C)
2. Delete a pasta `whatsapp-session` na raiz do projeto
3. Inicie o servidor novamente
4. Escaneie o QR Code novamente

### QR Code não aparece

**Soluções:**
1. Aguarde alguns segundos (pode demorar)
2. Verifique os logs do terminal
3. Tente inicializar manualmente via API
4. Verifique se o Chrome está instalado

### Conecta mas desconecta logo depois

**Verificações:**
1. ✅ Sua conexão com a internet está estável?
2. ✅ O WhatsApp Web não foi desconectado manualmente?
3. ✅ Não há outros processos usando o WhatsApp?

**Solução:**
- Tente usar `headless: false` temporariamente no código para debug
- Verifique os logs do terminal para mais detalhes

### Erro ao enviar mensagens

**Verificações:**
1. ✅ WhatsApp está conectado? (verifique o indicador no painel)
2. ✅ Número está no formato correto? (com DDD, ex: 11999999999)
3. ✅ O número existe no WhatsApp?

**Solução:**
- Verifique os logs do servidor
- Teste enviando uma mensagem manualmente primeiro

## Dicas Importantes

- ✅ **Mantenha o WhatsApp Web aberto** em algum navegador enquanto o bot está rodando
- ✅ **Não desconecte o WhatsApp Web** manualmente
- ✅ **Mantenha a sessão ativa** - não feche o navegador do Chrome usado pelo open-wa
- ✅ **Primeira vez pode demorar** - aguarde o QR Code aparecer
- ✅ **Sessão é salva** - após conectar uma vez, não precisará escanear novamente (a menos que delete a pasta `whatsapp-session`)

## Estrutura de Arquivos

```
botchat/
├── whatsapp-session/     # Sessão salva do WhatsApp (não commitar!)
│   └── ...
└── ...
```

**⚠️ IMPORTANTE:** Não commite a pasta `whatsapp-session` no Git! Ela contém dados sensíveis da sua sessão.

## Diferenças do Venom

- ✅ Mais estável e atualizado
- ✅ Melhor suporte a multi-device
- ✅ Sessão salva automaticamente (LocalAuth)
- ✅ QR Code mais confiável
- ✅ Melhor tratamento de erros

## Suporte

Para mais informações sobre o open-wa:
- Documentação: https://open-wa.github.io/wa-automate-docs/
- GitHub: https://github.com/open-wa/wa-automate-nodejs

