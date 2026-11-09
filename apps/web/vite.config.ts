import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

const repositoryRoot = fileURLToPath(new URL('../..', import.meta.url));
export default defineConfig(({ mode, command }) => {
  // Port overrides belong to the dev server; loading local NODE_ENV while building changes React's build mode.
  const env = command === 'serve' ? loadEnv(mode, repositoryRoot, ['PORT', 'WEB_PORT']) : {};
  const apiPort = Number(process.env.PORT ?? env.PORT ?? 3001);
  const webPort = Number(process.env.WEB_PORT ?? env.WEB_PORT ?? 5173);
  for (const port of [apiPort, webPort]) {
    if (!Number.isInteger(port) || port < 1 || port > 65535)
      throw new Error('PORT/WEB_PORT phải là số nguyên trong 1..65535.');
  }
  return {
    root: fileURLToPath(new URL('.', import.meta.url)),
    plugins: [react()],
    server: {
      host: '127.0.0.1',
      port: webPort,
      strictPort: true,
      proxy: { '/api': `http://127.0.0.1:${apiPort}` },
    },
    build: {
      outDir: '../../dist/web',
      emptyOutDir: true,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/leaflet/')) return 'map';
            if (id.includes('node_modules/react') || id.includes('node_modules/scheduler/'))
              return 'react';
          },
        },
      },
    },
  };
});
