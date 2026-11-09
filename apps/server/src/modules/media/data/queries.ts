import type { Actor } from '@vcraft/contracts';
import type { Db } from '../../../db.ts';

export const findAssets = (db: Db, ids: string[]) =>
  db.mediaAsset.findMany({ where: { id: { in: ids } } });
export const publishAssets = (db: Db, ids: string[]) =>
  db.mediaAsset.updateMany({
    where: { id: { in: ids }, publicAt: null },
    data: { publicAt: new Date() },
  });
export const saveAssets = (
  db: Db,
  assets: { id: string; ownerId: string; width: number; height: number; bytes: number }[],
) => db.mediaAsset.createMany({ data: assets });
export const findAsset = (db: Db, id: string) => db.mediaAsset.findUnique({ where: { id } });
export const invitedReference = (db: Db, id: string, actor: Actor) =>
  db.quoteRequest.findFirst({
    where: {
      photoIds: { has: id },
      OR: [{ buyerId: actor.id }, { invitations: { some: { workshop: { ownerId: actor.id } } } }],
    },
    select: { id: true },
  });
