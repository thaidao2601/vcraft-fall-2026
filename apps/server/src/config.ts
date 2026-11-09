import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { z } from 'zod';

if (existsSync('.env')) process.loadEnvFile('.env');
const env = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3001),
    DATABASE_URL: z.string().startsWith('postgresql://'),
    SESSION_SECRET: z.string().min(32),
    PUBLIC_BASE_URL: z.url(),
    MEDIA_ROOT: z.string().default('.data/media'),
  })
  .parse(process.env);
if (
  env.NODE_ENV === 'production' &&
  (env.SESSION_SECRET.includes('local-development') ||
    new URL(env.PUBLIC_BASE_URL).protocol !== 'https:')
) {
  throw new Error('Production cần SESSION_SECRET riêng và PUBLIC_BASE_URL HTTPS.');
}
export const config = {
  ...env,
  MEDIA_ROOT: resolve(env.MEDIA_ROOT),
  PUBLIC_BASE_URL: new URL(env.PUBLIC_BASE_URL).origin,
};
