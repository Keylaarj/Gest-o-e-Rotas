import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';
import { prisma } from '../server/prisma.js';
import { runSeed } from '../server/seed.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbPath = path.resolve(__dirname, '..', 'prisma', 'dev.db');

async function main() {
  console.log('⚡ [Gestão e Rotas] Verificando integridade do banco de dados...');

  if (!existsSync(dbPath)) {
    console.log('📁 Criando banco de dados relacional SQLite...');
    execSync('npx prisma db push --skip-generate', { stdio: 'inherit' });
  }

  try {
    const count = await prisma.empresa.count();
    if (count === 0) {
      console.log('🌱 Populando dados iniciais com seed...');
      await runSeed();
    }
  } catch (err) {
    console.log('🔄 Sincronizando schema do Prisma...');
    execSync('npx prisma db push --skip-generate', { stdio: 'inherit' });
    await runSeed();
  } finally {
    await prisma.$disconnect();
  }

  console.log('✅ Banco de dados pronto e verificado com sucesso!\n');
}

main().catch((err) => {
  console.error('Aviso na preparação do banco de dados:', err.message);
  process.exit(0); // Não bloqueia o start caso já esteja em execução
});
