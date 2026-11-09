import { build } from 'esbuild';
import { resolve } from 'node:path';

process.env.NODE_ENV = 'production';
const { build: buildWeb } = await import('vite');
await buildWeb({ configFile: 'apps/web/vite.config.ts' });

await build({
  entryPoints: { main: 'apps/server/src/main.ts', admin: 'scripts/admin.ts' },
  outdir: 'dist/server',
  bundle: true,
  platform: 'node',
  target: 'node24',
  format: 'esm',
  packages: 'external',
  sourcemap: true,
  plugins: [
    {
      name: 'workspace-contracts',
      setup(b) {
        b.onResolve({ filter: /^@vcraft\/contracts$/ }, () => ({
          path: resolve('packages/contracts/src/index.ts'),
        }));
      },
    },
  ],
});
