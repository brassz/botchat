# 🚀 Como Criar o Executável OmniBot (Electron)

## Pré-requisitos

1. Node.js instalado (versão 18 ou superior)
2. Todas as dependências instaladas (`npm run install-all`)

## Passo a Passo

### Opção 1: Usando o script batch (Windows)

```bash
build-electron.bat
```

### Opção 2: Usando npm

```bash
npm run build-exe-win
```

### Opção 3: Manual

1. **Compilar o frontend:**
   ```bash
   cd client
   npm run build
   cd ..
   ```

2. **Criar o executável:**
   ```bash
   electron-builder --win
   ```

## Resultado

O executável será criado em `dist/`:
- **Instalador:** `OmniBot Setup X.X.X.exe` (NSIS installer)
- **Portable:** `OmniBot-X.X.X-portable.exe` (executável standalone)

## Distribuição

Para distribuir o executável:

1. **Opção 1 - Instalador (recomendado):**
   - Compartilhe o arquivo `OmniBot Setup X.X.X.exe`
   - O cliente instala normalmente e cria atalhos no desktop e menu iniciar

2. **Opção 2 - Portable:**
   - Compartilhe o arquivo `OmniBot-X.X.X-portable.exe`
   - O cliente pode executar diretamente sem instalação
   - Copie o arquivo `env.example` para a mesma pasta e renomeie para `.env`

3. **Configuração:**
   - Configure o arquivo `.env` com as credenciais do Supabase
   - Execute o aplicativo
   - A janela do Electron abrirá automaticamente

## Notas Importantes

- O executável inclui o frontend compilado e o servidor Express
- A sessão do WhatsApp será salva na pasta `whatsapp-session/` (criada automaticamente)
- O cliente **NÃO precisa ter Node.js instalado** - o Electron inclui tudo necessário
- O executável é standalone e não precisa de instalação (versão portable)
- **Sharp removido:** O módulo `sharp` foi removido. O sistema funciona normalmente sem ele. O `wpp-connect` pode usar `sharp` opcionalmente para processamento de imagens/stickers, mas não é necessário para o funcionamento básico do bot.

## Requisitos do Cliente

- Windows 10 ou superior
- Conexão com internet
- Credenciais do Supabase configuradas no arquivo `.env`

## Desenvolvimento

Para testar o Electron em modo desenvolvimento:

```bash
npm run electron
```

Isso iniciará o Electron sem criar o executável, útil para debug.

