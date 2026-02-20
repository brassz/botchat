@echo off
echo ========================================
echo Instalando dependencias do OmniBot
echo ========================================
echo.

echo [1/3] Instalando dependencias do servidor...
call npm install
if %errorlevel% neq 0 (
    echo ERRO ao instalar dependencias do servidor!
    pause
    exit /b 1
)

echo.
echo [2/3] Instalando dependencias do cliente...
cd client
call npm install
if %errorlevel% neq 0 (
    echo ERRO ao instalar dependencias do cliente!
    cd ..
    pause
    exit /b 1
)
cd ..

echo.
echo [3/3] Verificando arquivo .env...
if not exist .env (
    echo.
    echo AVISO: Arquivo .env nao encontrado!
    echo.
    echo Crie um arquivo .env na raiz do projeto com:
    echo   SUPABASE_URL=sua_url_do_supabase
    echo   SUPABASE_KEY=sua_chave_do_supabase
    echo   PORT=3001
    echo   NODE_ENV=development
    echo   WHATSAPP_SESSION_NAME=omnibot-session
    echo.
    echo Voce pode copiar o arquivo env.example para .env e preencher os valores.
    echo.
) else (
    echo Arquivo .env encontrado!
)

echo.
echo ========================================
echo Instalacao concluida!
echo ========================================
echo.
echo Para iniciar o sistema, execute:
echo   npm run dev
echo.
pause

