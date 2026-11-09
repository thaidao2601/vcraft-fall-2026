import type { Db } from '../../../db.ts';
import type { Prisma } from '../../../generated/prisma/client.ts';
export { withTransaction } from '../../../db.ts';
export const listNews = (db: Db, page: number, admin: boolean) =>
  db.news.findMany({
    where: admin ? {} : { isPublished: true },
    orderBy: { createdAt: 'desc' },
    skip: (page - 1) * 20,
    take: 21,
  });
export const findNews = (db: Db, id: string) => db.news.findUnique({ where: { id } });
export const saveNews = (db: Db, input: Prisma.NewsUncheckedCreateInput) =>
  db.news.create({ data: input });
export const updateNews = (
  db: Db,
  id: string,
  version: number,
  input: Prisma.NewsUpdateManyMutationInput,
) => db.news.updateMany({ where: { id, version }, data: { ...input, version: { increment: 1 } } });
