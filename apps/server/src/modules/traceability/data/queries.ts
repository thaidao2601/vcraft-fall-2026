import type { Db } from '../../../db.ts';
import type { Prisma } from '../../../generated/prisma/client.ts';
export { withTransaction } from '../../../db.ts';
const include = {
  product: { select: { id: true, name: true } },
  originProfile: true,
  milestones: { orderBy: { occurredAt: 'asc' } },
} as const;
export const findBatch = (db: Db, id: string) =>
  db.productionBatch.findUnique({ where: { id }, include });
export const findPublic = (db: Db, publicCode: string) =>
  db.productionBatch.findUnique({ where: { publicCode }, include });
export const listBatches = (db: Db, where: Prisma.ProductionBatchWhereInput, page: number) =>
  db.productionBatch.findMany({
    where,
    include,
    orderBy: { createdAt: 'desc' },
    skip: (page - 1) * 20,
    take: 21,
  });
export const findProduct = (db: Db, id: string) =>
  db.product.findUnique({
    where: { id },
    include: { workshop: { include: { currentProfile: true } } },
  });
export const findAllocation = (db: Db, id: string) =>
  db.allocation.findUnique({ where: { id }, include: { order: true, batches: true } });
export const touchOrder = (db: Db, id: string) =>
  db.order.update({ where: { id }, data: { version: { increment: 1 } } });
export const touchBatch = (db: Db, id: string) =>
  db.productionBatch.update({ where: { id }, data: { version: { increment: 1 } } });
export const createBatch = (db: Db, input: Prisma.ProductionBatchUncheckedCreateInput) =>
  db.productionBatch.create({ data: input, include });
export const createMilestone = (db: Db, input: Prisma.ProductionMilestoneUncheckedCreateInput) =>
  db.productionMilestone.create({ data: input });
export const findMilestone = (db: Db, id: string) =>
  db.productionMilestone.findUnique({ where: { id }, include: { batch: true } });
export const updateMilestone = (
  db: Db,
  id: string,
  version: number,
  input: Prisma.ProductionMilestoneUpdateManyMutationInput,
) =>
  db.productionMilestone.updateMany({
    where: { id, version },
    data: { ...input, version: { increment: 1 } },
  });
