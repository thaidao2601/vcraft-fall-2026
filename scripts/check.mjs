import { spawn } from 'node:child_process';

const npmCli = process.env.npm_execpath;
if (!npmCli) throw new Error('Chạy bằng npm run check để dùng đúng npm của môi trường.');
for (const name of [
  'format:check',
  'docs:check',
  'architecture:check',
  'typecheck',
  'test',
  'build',
]) {
  const child = spawn(process.execPath, [npmCli, 'run', name], { stdio: 'inherit' });
  const code = await new Promise((resolve, reject) => {
    child.once('error', reject);
    child.once('exit', (code) => resolve(code ?? 1));
  });
  if (code !== 0) {
    process.exitCode = code;
    break;
  }
}
