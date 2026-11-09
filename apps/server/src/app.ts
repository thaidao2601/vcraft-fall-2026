import express from 'express';
import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';
import pg from 'pg';
import helmet from 'helmet';
import { resolve } from 'node:path';
import { existsSync } from 'node:fs';
import { config } from './config.ts';
import { createDatabase } from './db.ts';
import { csrf } from './security/csrf.ts';
import { errorHandler } from './errors.ts';
import { identityModule } from './modules/identity/public.ts';
import { mediaModule } from './modules/media/public.ts';
import { workshopsModule } from './modules/workshops/public.ts';
import { catalogModule } from './modules/catalog/public.ts';
import { communityModule } from './modules/community/public.ts';
import { quotationsModule } from './modules/quotations/public.ts';
import { traceabilityModule } from './modules/traceability/public.ts';

export function createApp(
  options: {
    databaseUrl?: string;
    mediaRoot?: string;
    publicBaseUrl?: string;
    webRoot?: string;
  } = {},
) {
  const databaseUrl = options.databaseUrl ?? config.DATABASE_URL;
  const db = createDatabase(databaseUrl);
  const pool = new pg.Pool({
    connectionString: databaseUrl,
    max: 4,
    connectionTimeoutMillis: 5000,
  });
  const PgStore = connectPgSimple(session);
  const sessionStore = new PgStore({
    pool,
    createTableIfMissing: false,
    pruneSessionInterval: config.NODE_ENV === 'test' ? false : 900,
  });
  const identity = identityModule(db);
  const app = express();
  app.disable('x-powered-by');
  // Production compose exposes only Caddy; Express is exactly one trusted hop behind it.
  app.set('trust proxy', config.NODE_ENV === 'production' ? 1 : false);
  app.use(
    helmet({
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
      contentSecurityPolicy: {
        directives: {
          upgradeInsecureRequests: config.NODE_ENV === 'production' ? [] : null,
          imgSrc: ["'self'", 'data:', 'https://tile.openstreetmap.org'],
          styleSrc: ["'self'", "'unsafe-inline'"],
        },
      },
    }),
  );
  app.use('/api', (_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  app.get('/api/health', async (_req, res) => {
    try {
      await pool.query('SELECT 1');
      res.json({ status: 'ok' });
    } catch {
      res.status(503).json({ status: 'unavailable' });
    }
  });
  app.use(
    '/api',
    session({
      name: 'vcraft.sid',
      secret: config.SESSION_SECRET,
      resave: false,
      saveUninitialized: false,
      store: sessionStore,
      cookie: {
        httpOnly: true,
        sameSite: 'lax',
        secure: config.NODE_ENV === 'production',
        maxAge: 8 * 60 * 60 * 1000,
      },
    }),
  );
  app.use('/api', express.json({ limit: '128kb' }));
  app.use('/api', async (req, _res, next) => {
    req.actor = req.session.userId ? await identity.business.actor(req.session.userId) : null;
    next();
  });
  app.use('/api', csrf);
  app.use('/api/auth', identity.router);
  app.use('/api/media', mediaModule(db, options.mediaRoot ?? config.MEDIA_ROOT).router);
  app.use('/api/workshops', workshopsModule(db).router);
  app.use('/api', catalogModule(db).router);
  app.use('/api/news', communityModule(db).router);
  app.use('/api', quotationsModule(db).router);
  app.use('/api', traceabilityModule(db, options.publicBaseUrl ?? config.PUBLIC_BASE_URL).router);
  app.use('/api', (_req, res) =>
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Không tìm thấy đường dẫn.' } }),
  );
  const web = resolve(options.webRoot ?? 'dist/web');
  if (existsSync(web)) {
    app.use(express.static(web, { index: false }));
    app.get(/.*/, (req, res) => {
      if (req.path.includes('.')) {
        res.status(404).end();
        return;
      }
      res.sendFile('index.html', { root: web });
    });
  }
  app.use(errorHandler);
  return {
    app,
    db,
    async close() {
      sessionStore.close();
      await db.$disconnect();
      await pool.end();
    },
  };
}
