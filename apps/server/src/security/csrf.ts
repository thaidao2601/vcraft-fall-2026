import { randomBytes, timingSafeEqual } from 'node:crypto';
import type { RequestHandler } from 'express';
import { AppError } from '../errors.ts';

export const csrf: RequestHandler = (req, _res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    if (['/auth/session', '/auth/csrf'].includes(req.path))
      req.session.csrfToken ??= randomBytes(32).toString('hex');
    next();
    return;
  }
  const actual = req.get('X-CSRF-Token') ?? '';
  const expected = req.session.csrfToken;
  if (
    !expected ||
    Buffer.byteLength(actual) !== Buffer.byteLength(expected) ||
    !timingSafeEqual(Buffer.from(actual), Buffer.from(expected))
  ) {
    next(new AppError(403, 'CSRF_INVALID', 'Phiên thao tác đã thay đổi. Hãy tải lại trang.'));
    return;
  }
  next();
};
