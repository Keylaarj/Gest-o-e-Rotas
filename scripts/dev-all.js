import { spawn } from 'node:child_process';

console.log('Iniciando Gestão e Rotas (Backend API + Frontend Vite)...');

const isWin = process.platform === 'win32';
const npmCmd = isWin ? 'npm.cmd' : 'npm';

const serverProcess = spawn(npmCmd, ['run', 'server'], {
  stdio: 'inherit',
  shell: true
});

const viteProcess = spawn(npmCmd, ['run', 'dev'], {
  stdio: 'inherit',
  shell: true
});

const cleanup = () => {
  serverProcess.kill();
  viteProcess.kill();
  process.exit(0);
};

process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);
