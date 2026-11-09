import { createApp } from './app.ts';
import { config } from './config.ts';

const runtime = createApp();
const server = runtime.app.listen(
  config.PORT,
  config.NODE_ENV === 'production' ? '0.0.0.0' : '127.0.0.1',
  () => console.log(`vCraft backend: http://localhost:${config.PORT}`),
);
let stopping = false;
function shutdown() {
  if (stopping) return;
  stopping = true;
  server.close(() => {
    void runtime.close().then(() => process.exit(0));
  });
  setTimeout(() => process.exit(1), 10000).unref();
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
