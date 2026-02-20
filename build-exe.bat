@echo off
echo ========================================
echo    Build do Executavel OmniBot
echo ========================================
echo.

echo [1/3] Compilando frontend...
cd client
call npm run build
if %errorlevel% neq 0 (
    echo ERRO ao compilar frontend!
    cd ..
    pause
    exit /b 1
)
cd ..

echo.
echo [2/3] Verificando se OmniBot.exe esta em execucao...
if exist dist\OmniBot.exe (
    echo Tentando fechar OmniBot.exe se estiver em execucao...
    taskkill /F /IM OmniBot.exe >nul 2>&1
    if %errorlevel% equ 0 (
        echo OmniBot.exe foi fechado.
        timeout /t 2 /nobreak >nul
    ) else (
        echo OmniBot.exe nao esta em execucao ou ja foi fechado.
    )
)

echo Criando executavel...
call npx pkg server/launcher.js --targets node18-win-x64 --output dist/OmniBot.exe
if %errorlevel% neq 0 (
    echo.
    echo ERRO ao criar executavel!
    echo.
    echo Possiveis causas:
    echo   1. OmniBot.exe esta em execucao - feche-o e tente novamente
    echo   2. Sem permissao para escrever no diretorio dist/
    echo   3. Antivirus bloqueando a criacao do arquivo
    echo.
    echo Solucao: Feche o OmniBot.exe se estiver aberto e tente novamente.
    pause
    exit /b 1
)

echo.
echo [3/3] Copiando arquivos necessarios...
if not exist dist mkdir dist

REM Copiar frontend compilado para o mesmo diretório do executável
if exist client\dist (
    echo Copiando frontend compilado...
    xcopy /E /I /Y client\dist dist\client\dist >nul
    echo Frontend copiado com sucesso!
)

REM Sharp removido - não é necessário para o funcionamento básico
REM O wpp-connect pode usar sharp opcionalmente, mas funciona sem ele
REM Se precisar de processamento de imagens/stickers, instale o sharp separadamente

REM Copiar arquivos de configuração
if exist env.example copy env.example dist\env.example >nul
if exist README.md copy README.md dist\README.md >nul

REM Criar README para o executável
(
echo # OmniBot - Executavel
echo.
echo ## Como usar:
echo.
echo 1. Execute o arquivo OmniBot.exe
echo 2. O sistema abrira automaticamente no navegador em http://localhost:3001
echo 3. Configure o arquivo .env com suas credenciais do Supabase ^(copie o env.example para .env^)
echo 4. Configure as credenciais das 4 empresas ^(FRANCA, LITORAL, MOGIANA, IMPERATRIZ^)
echo.
echo ## Requisitos:
echo.
echo - Windows 10 ou superior
echo - Conexao com internet
echo - Credenciais do Supabase configuradas
echo.
echo ## Notas:
echo.
echo - O WhatsApp precisa ser conectado atraves do QR Code na aba "QRCODE"
echo - A sessao do WhatsApp sera salva na pasta whatsapp-session
echo - Para desconectar, use o botao na aba QRCODE
) > dist\README.txt

echo.
echo ========================================
echo    Build concluido com sucesso!
echo ========================================
echo.
echo O executavel esta em: dist\OmniBot.exe
echo.
echo Proximos passos:
echo   1. Copie a pasta dist/ para onde desejar
echo   2. Configure o arquivo .env com suas credenciais
echo   3. Execute OmniBot.exe
echo.
pause

