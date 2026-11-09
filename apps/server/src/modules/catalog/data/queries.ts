import type { Db } from '../../../db.ts';
import type { Prisma } from '../../../generated/prisma/client.ts';
export { withTransaction } from '../../../db.ts';
const include = { category: true, workshop: { include: { currentProfile: true } } } as const;
export const categories = (db: Db) => db.category.findMany({ orderBy: { name: 'asc' } });
export const categoryExists = (db: Db, id: string) => db.category.count({ where: { id } });
export const mineWorkshop = (db: Db, ownerId: string) =>
  db.workshop.findUnique({ where: { ownerId }, include: { currentProfile: true } });
export const findProduct = (db: Db, id: string) =>
  db.product.findUnique({ where: { id }, include });
export const listProducts = (db: Db, where: Prisma.ProductWhereInput, page: number) =>
  db.product.findMany({
    where,
    include,
    orderBy: { createdAt: 'desc' },
    skip: (page - 1) * 20,
    take: 21,
  });
export const createProduct = (db: Db, input: Prisma.ProductUncheckedCreateInput) =>
  db.product.create({ data: input, include });
export const updateProduct = (
  db: Db,
  id: string,
  version: number,
  input: Prisma.ProductUpdateManyMutationInput,
) =>
  db.product.updateMany({ where: { id, version }, data: { ...input, version: { increment: 1 } } });
