const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🔨 Iniciando build do executável OmniBot...\n');

// 1. Compilar o frontend
console.log('📦 [1/3] Compilando frontend...');
try {
  process.chdir('client');
  execSync('npm run build', { stdio: 'inherit' });
  process.chdir('..');
  console.log('✅ Frontend compilado com sucesso!\n');
} catch (error) {
  console.error('❌ Erro ao compilar frontend:', error.message);
  process.exit(1);
}

// 2. Verificar se o diretório dist existe
const distPath = path.join(__dirname, 'client', 'dist');
if (!fs.existsSync(distPath)) {
  console.error('❌ Diretório dist não encontrado após build!');
  process.exit(1);
}

// 3. Criar executável com pkg
console.log('🔨 [2/3] Criando executável...');
try {
  execSync('npx pkg server/launcher.js --targets node18-win-x64 --output dist/OmniBot.exe', { stdio: 'inherit' });
  console.log('✅ Executável criado com sucesso!\n');
} catch (error) {
  console.error('❌ Erro ao criar executável:', error.message);
  process.exit(1);
}

// 4. Criar arquivo .env.example na pasta dist
console.log('📝 [3/3] Criando arquivos de configuração...');
const distDir = path.join(__dirname, 'dist');
if (!fs.existsSync(distDir)) {
  fs.mkdirSync(distDir, { recursive: true });
}

// Copiar env.example para dist
if (fs.existsSync('env.example')) {
  fs.copyFileSync('env.example', path.join(distDir, 'env.example'));
  console.log('✅ Arquivo env.example copiado para dist/');
}

// Criar README para o executável
const readmeContent = `# OmniBot - Executável

## Como usar:

1. Execute o arquivo OmniBot.exe
2. O sistema abrirá automaticamente no navegador em http://localhost:3001
3. Configure o arquivo .env com suas credenciais do Supabase (copie o env.example para .env)
4. Configure as credenciais das 4 empresas (FRANCA, LITORAL, MOGIANA, IMPERATRIZ)

## Requisitos:

- Windows 10 ou superior
- Conexão com internet
- Credenciais do Supabase configuradas

## Notas:

- O WhatsApp precisa ser conectado através do QR Code na aba "QRCODE"
- A sessão do WhatsApp será salva na pasta whatsapp-session
- Para desconectar, use o botão na aba QRCODE

## Suporte:

Em caso de problemas, verifique:
1. Se o arquivo .env está configurado corretamente
2. Se as portas 3001 não estão sendo usadas por outro aplicativo
3. Se o firewall não está bloqueando a aplicação
`;

fs.writeFileSync(path.join(distDir, 'README.txt'), readmeContent);
console.log('✅ README.txt criado em dist/');

console.log('\n🎉 Build concluído com sucesso!');
console.log('📁 O executável está em: dist/OmniBot.exe');
console.log('\n💡 Próximos passos:');
console.log('   1. Copie a pasta dist/ para onde desejar');
console.log('   2. Configure o arquivo .env com suas credenciais');
console.log('   3. Execute OmniBot.exe');

