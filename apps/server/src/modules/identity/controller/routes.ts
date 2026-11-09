import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { randomBytes } from 'node:crypto';
import { loginInput, registerInput } from '@vcraft/contracts';
import type { createIdentity } from '../business/identity.ts';

export function identityRoutes(business: ReturnType<typeof createIdentity>) {
  const r = Router();
  r.get('/session', (req, res) => res.json({ actor: req.actor, csrfToken: req.session.csrfToken }));
  r.get('/csrf', (req, res) => res.json({ csrfToken: req.session.csrfToken }));
  const authenticateLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: {
      error: { code: 'RATE_LIMIT', message: 'Quá nhiều lần thử. Vui lòng chờ rồi thử lại.' },
    },
  });
  for (const action of ['login', 'register'] as const)
    r.post(`/${action}`, authenticateLimit, async (req, res) => {
      const actor =
        action === 'login'
          ? await business.login(loginInput.parse(req.body))
          : await business.register(registerInput.parse(req.body));
      await new Promise<void>((resolve, reject) =>
        req.session.regenerate((error) => (error ? reject(error) : resolve())),
      );
      req.session.userId = actor.id;
      req.session.csrfToken = randomBytes(32).toString('hex');
      res
        .status(action === 'register' ? 201 : 200)
        .json({ actor, csrfToken: req.session.csrfToken });
    });
  r.post('/logout', async (req, res) => {
    await new Promise<void>((resolve, reject) =>
      req.session.destroy((error) => (error ? reject(error) : resolve())),
    );
    res.clearCookie('vcraft.sid').json({ ok: true });
  });
  return r;
}
