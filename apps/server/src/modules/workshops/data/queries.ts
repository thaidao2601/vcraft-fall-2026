import type { Db } from '../../../db.ts';
export { withTransaction } from '../../../db.ts';
const workshopInclude = { currentProfile: true } as const;
export const findWorkshop = (db: Db, id: string) =>
  db.workshop.findUnique({
    where: { id },
    include: { ...workshopInclude, profiles: { orderBy: { revision: 'desc' }, take: 30 } },
  });
export const findMine = (db: Db, ownerId: string) =>
  db.workshop.findUnique({
    where: { ownerId },
    include: { ...workshopInclude, profiles: { orderBy: { revision: 'desc' }, take: 30 } },
  });
export const listPublic = (db: Db) =>
  db.workshop.findMany({
    where: { currentProfileId: { not: null } },
    include: workshopInclude,
    orderBy: { createdAt: 'asc' },
    take: 200,
  });
export const pendingProfiles = (db: Db) =>
  db.profileVersion.findMany({
    where: { status: 'PENDING' },
    include: { workshop: { select: { ownerId: true } } },
    orderBy: { createdAt: 'asc' },
    take: 100,
  });
export const findProfile = (db: Db, id: string) =>
  db.profileVersion.findUnique({ where: { id }, include: { workshop: true } });
export const categoryCount = (db: Db, ids: string[]) =>
  db.category.count({ where: { id: { in: ids } } });
export const touchWorkshop = (db: Db, id: string, version?: number) =>
  db.workshop.updateMany({
    where: { id, ...(version !== undefined ? { version } : {}) },
    data: { version: { increment: 1 } },
  });
export async function submitProfile(db: Db, workshopId: string, payload: object) {
  const max = await db.profileVersion.aggregate({
    where: { workshopId },
    _max: { revision: true },
  });
  await db.profileVersion.updateMany({
    where: { workshopId, status: 'PENDING' },
    data: { status: 'SUPERSEDED', reviewReason: 'Đã thay bằng hồ sơ mới do xưởng gửi.' },
  });
  return db.profileVersion.create({
    data: {
      workshopId,
      revision: (max._max.revision ?? 0) + 1,
      payload: JSON.parse(JSON.stringify(payload)),
    },
  });
}
export const decideProfile = (
  db: Db,
  id: string,
  approved: boolean,
  reviewer: string,
  reason: string,
) =>
  db.profileVersion.update({
    where: { id },
    data: {
      status: approved ? 'APPROVED' : 'REJECTED',
      reviewedBy: reviewer,
      reviewedAt: new Date(),
      reviewReason: reason,
    },
  });
export const activateProfile = (db: Db, workshopId: string, profileId: string) =>
  db.workshop.update({ where: { id: workshopId }, data: { currentProfileId: profileId } });
export const setVisit = (db: Db, id: string, visitStatus: boolean, openingHours: string) =>
  db.workshop.update({
    where: { id },
    data: { visitStatus, openingHours, version: { increment: 1 } },
  });
