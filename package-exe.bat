@echo off
echo ========================================
echo    Empacotando OmniBot para Distribuicao
echo ========================================
echo.

REM Criar diretório de distribuição
if exist dist-package rmdir /S /Q dist-package
mkdir dist-package

echo [1/4] Compilando frontend...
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
echo [2/4] Verificando se OmniBot.exe esta em execucao...
if exist dist-package\OmniBot.exe (
    echo Tentando fechar OmniBot.exe se estiver em execucao...
    taskkill /F /IM OmniBot.exe >nul 2>&1
    if %errorlevel% equ 0 (
        echo OmniBot.exe foi fechado.
        timeout /t 2 /nobreak >nul
    )
)

echo Criando executavel...
call npx pkg server/launcher.js --targets node18-win-x64 --output dist-package/OmniBot.exe
if %errorlevel% neq 0 (
    echo.
    echo ERRO ao criar executavel!
    echo.
    echo Possiveis causas:
    echo   1. OmniBot.exe esta em execucao - feche-o e tente novamente
    echo   2. Sem permissao para escrever no diretorio dist-package/
    echo   3. Antivirus bloqueando a criacao do arquivo
    echo.
    echo Solucao: Feche o OmniBot.exe se estiver aberto e tente novamente.
    pause
    exit /b 1
)

echo.
echo [3/4] Copiando arquivos necessarios...

REM Copiar frontend compilado
if exist client\dist (
    echo Copiando frontend compilado...
    xcopy /E /I /Y client\dist dist-package\client\dist >nul
    echo Frontend copiado!
)

REM Sharp removido - não é necessário para o funcionamento básico
REM O wpp-connect pode usar sharp opcionalmente, mas funciona sem ele
REM Se precisar de processamento de imagens/stickers, instale o sharp separadamente

REM Copiar arquivos de configuração
if exist env.example copy env.example dist-package\env.example >nul
if exist README.md copy README.md dist-package\README.md >nul

REM Criar README para o executável
(
echo # OmniBot - Executavel
echo.
echo ## Como usar:
echo.
echo 1. Execute o arquivo OmniBot.exe
echo 2. O sistema abrira automaticamente no navegador em http://localhost:3001
echo 3. Configure o arquivo .env com suas credenciais do Supabase
echo    - Copie o arquivo env.example para .env
echo    - Preencha as credenciais das 4 empresas: FRANCA, LITORAL, MOGIANA, IMPERATRIZ
echo.
echo ## Requisitos:
echo.
echo - Windows 10 ou superior
echo - Conexao com internet
echo - Credenciais do Supabase configuradas
echo.
echo ## Notas Importantes:
echo.
echo - O WhatsApp precisa ser conectado atraves do QR Code na aba "QRCODE"
echo - A sessao do WhatsApp sera salva na pasta whatsapp-session ^(criada automaticamente^)
echo - Para desconectar, use o botao na aba QRCODE
echo - O executavel e standalone - nao precisa de Node.js instalado
echo.
echo ## Distribuicao:
echo.
echo Voce pode compartilhar toda a pasta dist-package com outras pessoas.
echo Elas precisarao apenas configurar o arquivo .env com as credenciais do Supabase.
) > dist-package\README.txt

echo.
echo [4/4] Criando arquivo de instrucoes...
(
echo ========================================
echo    INSTRUCOES DE INSTALACAO
echo ========================================
echo.
echo 1. Copie toda a pasta dist-package para onde desejar
echo 2. Renomeie a pasta se quiser ^(ex: OmniBot^)
echo 3. Configure o arquivo .env:
echo    - Copie env.example para .env
echo    - Preencha as credenciais do Supabase para as 4 empresas
echo 4. Execute OmniBot.exe
echo 5. O navegador abrira automaticamente em http://localhost:3001
echo.
echo ========================================
echo    CONFIGURACAO DO .ENV
echo ========================================
echo.
echo Abra o arquivo env.example e copie o conteudo para um novo arquivo chamado .env
echo Preencha as credenciais do Supabase para cada empresa:
echo.
echo - SUPABASE_URL_FRANCA
echo - SUPABASE_KEY_FRANCA
echo - SUPABASE_URL_LITORAL
echo - SUPABASE_KEY_LITORAL
echo - SUPABASE_URL_MOGIANA
echo - SUPABASE_KEY_MOGIANA
echo - SUPABASE_URL_IMPERATRIZ
echo - SUPABASE_KEY_IMPERATRIZ
echo.
echo ========================================
) > dist-package\INSTALACAO.txt

echo.
echo ========================================
echo    Empacotamento concluido!
echo ========================================
echo.
echo O pacote completo esta em: dist-package\
echo.
echo Conteudo:
echo   - OmniBot.exe ^(executavel principal^)
echo   - client\dist\ ^(frontend compilado^)
echo   - env.example ^(exemplo de configuracao^)
echo   - README.txt ^(instrucoes^)
echo   - INSTALACAO.txt ^(guia de instalacao^)
echo.
echo Para distribuir:
echo   1. Compacte a pasta dist-package em um ZIP
echo   2. Compartilhe o arquivo ZIP
echo   3. O cliente deve extrair e seguir as instrucoes
echo.
pause

