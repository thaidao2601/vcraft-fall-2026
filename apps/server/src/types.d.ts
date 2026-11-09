import type { Actor } from '@vcraft/contracts';
declare global {
  namespace Express {
    interface Request {
      actor: Actor | null;
    }
  }
}
declare module 'express-session' {
  interface SessionData {
    userId?: string;
    csrfToken?: string;
  }
}
export {};
