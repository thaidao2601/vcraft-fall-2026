import {
  productInput,
  productUpdate,
  type Actor,
  type listQuery,
  type inspectionInput,
} from '@vcraft/contracts';
import type { z } from 'zod';
import type { PrismaClient } from '../../../generated/prisma/client.ts';
import { allowed, ensure } from '../../../errors.ts';
import { workshopView } from '../../../views.ts';
import { history, recordAudit } from '../../../audit.ts';
import { verifyAssets } from '../../media/public.ts';
import * as data from '../data/queries.ts';

const view = (p: NonNullable<Awaited<ReturnType<typeof data.findProduct>>>) => ({
  id: p.id,
  name: p.name,
  description: p.description,
  workshopId: p.workshopId,
  categoryId: p.categoryId,
  unitPriceVnd: p.unitPriceVnd.toString(),
  photoIds: p.photoIds,
  isListed: p.isListed,
  version: p.version,
  category: p.category,
  workshop: workshopView(p.workshop),
});
export function createCatalog(db: PrismaClient) {
  return {
    categories: () => data.categories(db),
    async list(actor: Actor | null, q: z.infer<typeof listQuery>, mine = false) {
      if (mine) allowed(actor, 'ARTISAN', 'ADMIN');
      const items = await data.listProducts(
        db,
        {
          ...(mine
            ? actor!.role === 'ADMIN'
              ? {}
              : { workshop: { ownerId: actor!.id } }
            : { isListed: true, workshop: { currentProfileId: { not: null } } }),
          ...(q.categoryId ? { categoryId: q.categoryId } : {}),
          ...(q.workshopId ? { workshopId: q.workshopId } : {}),
          ...(q.q ? { name: { contains: q.q, mode: 'insensitive' as const } } : {}),
        },
        q.page,
      );
      return { items: items.slice(0, 20).map(view), page: q.page, hasMore: items.length > 20 };
    },
    async get(actor: Actor | null, id: string) {
      const p = await data.findProduct(db, id);
      const isOwner = actor && (actor.role === 'ADMIN' || p?.workshop.ownerId === actor.id);
      ensure(
        p && ((p.isListed && p.workshop.currentProfileId) || isOwner),
        404,
        'NOT_FOUND',
        'Không tìm thấy sản phẩm.',
      );
      return {
        ...view(p),
        ...(isOwner ? { history: await history(db, 'PRODUCT', id, actor!) } : {}),
      };
    },
    async save(
      actor: Actor | null,
      input: z.infer<typeof productInput> | z.infer<typeof productUpdate>,
      id?: string,
    ) {
      allowed(actor, 'ARTISAN');
      return data.withTransaction(db, async (tx) => {
        const workshop = await data.mineWorkshop(tx, actor.id);
        ensure(
          workshop?.currentProfileId,
          403,
          'WORKSHOP_PENDING',
          'Hồ sơ xưởng cần được BQL duyệt trước.',
        );
        ensure(
          await data.categoryExists(tx, input.categoryId),
          422,
          'CATEGORY_INVALID',
          'Phân loại không tồn tại.',
        );
        const body = productInput.parse(input);
        const previous = id ? await data.findProduct(tx, id) : null;
        if (id)
          ensure(
            previous?.workshop.ownerId === actor.id,
            404,
            'NOT_FOUND',
            'Không tìm thấy sản phẩm của bạn.',
          );
        await verifyAssets(tx, actor.id, body.photoIds, true);
        let product;
        if (id) {
          const result = await data.updateProduct(
            tx,
            id,
            (input as z.infer<typeof productUpdate>).expectedVersion,
            body,
          );
          ensure(result.count, 409, 'PRODUCT_CHANGED', 'Sản phẩm đã thay đổi. Hãy tải lại.');
          product = (await data.findProduct(tx, id))!;
        } else product = await data.createProduct(tx, { ...body, workshopId: workshop.id });
        await recordAudit(tx, actor, {
          action: id ? 'PRODUCT_UPDATED' : 'PRODUCT_CREATED',
          targetType: 'PRODUCT',
          targetId: product.id,
          workshopId: workshop.id,
          details: { before: previous ? view(previous) : null, after: body },
        });
        return view(product);
      });
    },
    async inspect(actor: Actor | null, id: string, input: z.infer<typeof inspectionInput>) {
      allowed(actor, 'ADMIN');
      return data.withTransaction(db, async (tx) => {
        const p = await data.findProduct(tx, id);
        ensure(p, 404, 'NOT_FOUND', 'Không tìm thấy sản phẩm.');
        return recordAudit(tx, actor, {
          action: 'INSPECTION_RECORDED',
          targetType: 'PRODUCT',
          targetId: id,
          workshopId: p.workshopId,
          reason: input.reason,
          details: { result: input.result },
        });
      });
    },
  };
}
