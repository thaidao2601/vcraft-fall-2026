import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { id } from '@vcraft/contracts';
import { allowed, AppError } from '../../../errors.ts';
import type { createMedia } from '../business/media.ts';

export function mediaRoutes(b: ReturnType<typeof createMedia>) {
  const r = Router();
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024, files: 8, fields: 0, parts: 9 },
  });
  r.post(
    '/',
    (req, _res, next) => {
      allowed(req.actor);
      next();
    },
    upload.array('images', 8),
    async (req, res) =>
      res.status(201).json(await b.upload(req.actor, req.files as Express.Multer.File[])),
  );
  r.get('/:id/:variant', async (req, res, next) => {
    const asset = await b.read(
      req.actor,
      id.parse(req.params.id),
      z.enum(['master', 'thumb']).parse(req.params.variant),
    );
    res.setHeader(
      'Cache-Control',
      asset.public ? 'public, max-age=86400, immutable' : 'private, no-store',
    );
    // MEDIA_ROOT may be a local dot-directory; the path already contains a server-owned UUID.
    res.sendFile(asset.file, { dotfiles: 'allow' }, (error) => {
      if (error)
        next(
          'status' in error && error.status === 404
            ? new AppError(404, 'NOT_FOUND', 'Không tìm thấy ảnh.')
            : error,
        );
    });
  });
  return r;
}
