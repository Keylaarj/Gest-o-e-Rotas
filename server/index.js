import { createServer } from 'node:http';
import dotenv from 'dotenv';
import { createApp } from './app.js';
import { runSeed } from './seed.js';
import { prisma } from './prisma.js';

dotenv.config();

const app = createApp();
const port = Number(process.env.PORT || 3001);
const server = createServer(app);

async function startServer() {
  try {
    // Verifica se o banco precisa de seed inicial
    const count = await prisma.empresa.count();
    if (count === 0) {
      await runSeed();
    }
  } catch (err) {
    console.warn('Aviso no seed automático inicial:', err.message);
  }

  server.listen(port, () => {
    console.log(`\n🚀 Gestão e Rotas — Backend API online: http://localhost:${port}`);
    console.log(`📍 Endpoints REST disponíveis em http://localhost:${port}/api`);
  });
}

startServer();

const shutdown = async () => {
  console.log('\nEncerrando servidor com segurança...');
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
