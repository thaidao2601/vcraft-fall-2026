import { existsSync } from 'node:fs';
import { defineConfig } from 'prisma/config';

if (existsSync('.env')) process.loadEnvFile('.env');
export default defineConfig({
  schema: 'apps/server/prisma/schema.prisma',
  migrations: { path: 'apps/server/prisma/migrations' },
  datasource: {
    url: process.env.DATABASE_URL ?? 'postgresql://vcraft:vcraft_local@127.0.0.1:5432/vcraft',
  },
});
