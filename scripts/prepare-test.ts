import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import pg from 'pg';

if (existsSync('.env')) process.loadEnvFile('.env');
const target = process.env.TEST_DATABASE_URL;
if (!target) throw new Error('Thiếu TEST_DATABASE_URL.');
const url = new URL(target),
  name = decodeURIComponent(url.pathname.slice(1));
if (
  !['localhost', '127.0.0.1'].includes(url.hostname) ||
  !name.endsWith('_test') ||
  name.length > 63
)
  throw new Error('Chỉ chuẩn bị database local kết thúc _test.');
const maintenance = new URL(url);
maintenance.pathname = '/postgres';
const pool = new pg.Pool({ connectionString: maintenance.toString(), max: 1 });
try {
  if (!(await pool.query('SELECT 1 FROM pg_database WHERE datname = $1', [name])).rowCount)
    await pool.query(`CREATE DATABASE "${name.replaceAll('"', '""')}"`);
} finally {
  await pool.end();
}
const child = spawn(process.execPath, ['node_modules/prisma/build/index.js', 'migrate', 'deploy'], {
  stdio: 'inherit',
  env: { ...process.env, DATABASE_URL: target },
});
child.on('error', (error) => {
  console.error(error.message);
  process.exitCode = 1;
});
child.on('exit', (code) => {
  process.exitCode = code ?? 1;
});
