import { mkdir, open, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import type { Actor } from '@vcraft/contracts';
import type { PrismaClient } from '../../../generated/prisma/client.ts';
import { withTransaction, type Db } from '../../../db.ts';
import { ensure, allowed, AppError } from '../../../errors.ts';
import * as data from '../data/queries.ts';

export async function verifyAssets(db: Db, ownerId: string, ids: string[], makePublic = false) {
  const unique = [...new Set(ids)];
  const assets = await data.findAssets(db, unique);
  ensure(
    assets.length === unique.length && assets.every((a) => a.ownerId === ownerId),
    403,
    'ASSET_FORBIDDEN',
    'Ảnh không tồn tại hoặc không thuộc người đăng.',
  );
  if (makePublic && unique.length) await data.publishAssets(db, unique);
}
export function createMedia(db: PrismaClient, root: string) {
  return {
    async upload(actor: Actor | null, files: Express.Multer.File[]) {
      allowed(actor);
      ensure(files.length > 0, 422, 'NO_IMAGES', 'Hãy chọn ít nhất một ảnh.');
      await mkdir(root, { recursive: true });
      const written: string[] = [];
      const assets: {
        id: string;
        ownerId: string;
        width: number;
        height: number;
        bytes: number;
      }[] = [];
      try {
        for (const file of files) {
          let result: { data: Buffer; info: { width: number; height: number } };
          let thumbnail: Buffer;
          try {
            const options = { limitInputPixels: 40_000_000, failOn: 'warning' as const };
            const metadata = await sharp(file.buffer, options).metadata();
            ensure(
              ['jpeg', 'png', 'webp'].includes(metadata.format ?? ''),
              415,
              'IMAGE_FORMAT',
              'Chỉ nhận ảnh JPEG, PNG hoặc WebP.',
            );
            result = await sharp(file.buffer, options)
              .rotate()
              .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
              .webp({ quality: 82 })
              .toBuffer({ resolveWithObject: true });
            thumbnail = await sharp(result.data)
              .resize({ width: 420, height: 420, fit: 'inside', withoutEnlargement: true })
              .webp({ quality: 76 })
              .toBuffer();
          } catch (error) {
            if (error instanceof AppError) throw error;
            throw new AppError(
              415,
              'INVALID_IMAGE',
              'Ảnh không đọc được hoặc vượt giới hạn số pixel.',
            );
          }
          const id = randomUUID();
          for (const [variant, buffer] of [
            ['master', result.data],
            ['thumb', thumbnail],
          ] as const) {
            const filePath = join(root, `${id}-${variant}.webp`);
            const handle = await open(filePath, 'wx');
            written.push(filePath);
            try {
              await handle.writeFile(buffer);
            } finally {
              await handle.close();
            }
          }
          assets.push({
            id,
            ownerId: actor.id,
            width: result.info.width,
            height: result.info.height,
            bytes: result.data.length,
          });
        }
        await withTransaction(db, (tx) => data.saveAssets(tx, assets));
        return assets;
      } catch (error) {
        await Promise.all(written.map((p) => rm(p, { force: true })));
        throw error;
      }
    },
    async read(actor: Actor | null, id: string, variant: 'master' | 'thumb') {
      const asset = await data.findAsset(db, id);
      ensure(asset, 404, 'NOT_FOUND', 'Không tìm thấy ảnh.');
      const permitted =
        asset.publicAt ||
        (actor &&
          (actor.role === 'ADMIN' ||
            asset.ownerId === actor.id ||
            (await data.invitedReference(db, id, actor))));
      ensure(permitted, 404, 'NOT_FOUND', 'Không tìm thấy ảnh.');
      return { file: join(root, `${asset.id}-${variant}.webp`), public: !!asset.publicAt };
    },
  };
}
