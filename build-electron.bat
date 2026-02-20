@echo off
echo ========================================
echo    Build do Executavel OmniBot (Electron)
echo ========================================
echo.

REM Obter caminho da área de trabalho
set "DESKTOP=%USERPROFILE%\Desktop"
if exist "%USERPROFILE%\Área de Trabalho" (
    set "DESKTOP=%USERPROFILE%\Área de Trabalho"
)

set "OUTPUT_DIR=%DESKTOP%\OmniBot-Build"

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
tasklist /FI "IMAGENAME eq OmniBot.exe" 2>NUL | find /I "OmniBot.exe" >NUL
if %errorlevel% equ 0 (
    echo ⚠️  Fechando OmniBot.exe em execucao...
    taskkill /IM OmniBot.exe /F >NUL
    timeout /t 2 /nobreak >NUL
    echo ✅ OmniBot.exe fechado.
)

echo.
echo [3/3] Criando executavel com Electron Builder...
echo 📁 O executavel sera salvo em: %OUTPUT_DIR%
echo.

REM Criar diretório de saída se não existir
if not exist "%OUTPUT_DIR%" mkdir "%OUTPUT_DIR%"

REM Executar electron-builder com output customizado
call npx electron-builder --win --config.directories.output="%OUTPUT_DIR%"
if %errorlevel% neq 0 (
    echo.
    echo ERRO ao criar executavel!
    echo.
    echo Possiveis causas:
    echo   1. OmniBot.exe esta em execucao - feche-o e tente novamente
    echo   2. Sem permissao para escrever na area de trabalho
    echo   3. Antivirus bloqueando a criacao do arquivo
    echo   4. Electron Builder nao instalado - execute: npm install
    echo.
    pause
    exit /b 1
)

echo.
echo ========================================
echo    Build concluido com sucesso!
echo ========================================
echo.
echo O executavel esta em: %OUTPUT_DIR%
echo.
echo Proximos passos:
echo   1. Acesse a pasta OmniBot-Build na sua area de trabalho
echo   2. Configure o arquivo .env com suas credenciais
echo   3. Execute o instalador ou o arquivo portable
echo.
pause

