import {
  milestoneInput,
  type batchInput,
  type milestoneUpdate,
  type inspectionInput,
  type Actor,
} from '@vcraft/contracts';
import type { z } from 'zod';
import QRCode from 'qrcode';
import type { PrismaClient } from '../../../generated/prisma/client.ts';
import { allowed, ensure } from '../../../errors.ts';
import { recordAudit, history } from '../../../audit.ts';
import { batchView } from '../../../views.ts';
import { verifyAssets } from '../../media/public.ts';
import * as data from '../data/queries.ts';

export function createTraceability(db: PrismaClient, publicBaseUrl: string) {
  return {
    async forProduct(productId: string, page: number) {
      const product = await data.findProduct(db, productId);
      ensure(
        product?.isListed && product.workshop.currentProfileId,
        404,
        'NOT_FOUND',
        'Không tìm thấy sản phẩm.',
      );
      const items = await data.listBatches(db, { productId }, page);
      return {
        items: items.slice(0, 20).map((b) => batchView(b)),
        page,
        hasMore: items.length > 20,
      };
    },
    async list(actor: Actor | null, page: number) {
      allowed(actor, 'ARTISAN', 'ADMIN');
      const items = await data.listBatches(
        db,
        actor.role === 'ADMIN' ? {} : { workshopId: actor.workshopId ?? '' },
        page,
      );
      return {
        items: items.slice(0, 20).map((b) => batchView(b, true)),
        page,
        hasMore: items.length > 20,
      };
    },
    async trace(actor: Actor | null, code: string) {
      const b = await data.findPublic(db, code);
      ensure(b, 404, 'NOT_FOUND', 'Không tìm thấy lô.');
      const isOwner = actor && (actor.role === 'ADMIN' || actor.workshopId === b.workshopId);
      return {
        ...batchView(b, !!isOwner),
        publicUrl: `${publicBaseUrl}/truy-xuat/${b.publicCode}`,
        ...(isOwner ? { history: await history(db, 'BATCH', b.id, actor!) } : {}),
      };
    },
    async qr(code: string) {
      const b = await data.findPublic(db, code);
      ensure(b, 404, 'NOT_FOUND', 'Không tìm thấy lô.');
      return QRCode.toBuffer(`${publicBaseUrl}/truy-xuat/${b.publicCode}`, {
        width: 512,
        margin: 2,
        errorCorrectionLevel: 'M',
        type: 'png',
      });
    },
    async create(actor: Actor | null, input: z.infer<typeof batchInput>) {
      allowed(actor, 'ARTISAN');
      return data.withTransaction(db, async (tx) => {
        const product = await data.findProduct(tx, input.productId);
        ensure(
          product?.workshop.ownerId === actor.id && product.workshop.currentProfileId,
          403,
          'WORKSHOP_PENDING',
          'Cần sản phẩm của xưởng bạn đã được duyệt.',
        );
        if (input.allocationId) {
          const root = await data.findAllocation(tx, input.allocationId);
          ensure(
            root?.workshopId === product.workshopId,
            404,
            'NOT_FOUND',
            'Phần việc không thuộc xưởng.',
          );
          await data.touchOrder(tx, root.orderId);
          const allocation = (await data.findAllocation(tx, input.allocationId))!;
          ensure(
            !['DELIVERED', 'CANCELLED', 'HANDED_OVER'].includes(allocation.status),
            409,
            'INVALID_STATE',
            'Phần việc đã bàn giao/kết thúc.',
          );
          ensure(
            allocation.batches.reduce((sum, b) => sum + b.quantity, 0) + input.quantity <=
              allocation.quantity,
            422,
            'BATCH_QUANTITY_EXCEEDED',
            'Tổng số lượng lô vượt số lượng phần việc.',
          );
        }
        const b = await data.createBatch(tx, {
          ...input,
          workshopId: product.workshopId,
          originProfileId: product.workshop.currentProfileId,
        });
        await recordAudit(tx, actor, {
          action: 'BATCH_CREATED',
          targetType: 'BATCH',
          targetId: b.id,
          workshopId: b.workshopId,
          details: { ...input, originProfileId: b.originProfileId },
        });
        return batchView(b, true);
      });
    },
    async milestone(
      actor: Actor | null,
      batchId: string,
      input: z.infer<typeof milestoneInput> | z.infer<typeof milestoneUpdate>,
      milestoneId?: string,
    ) {
      allowed(actor, 'ARTISAN');
      return data.withTransaction(db, async (tx) => {
        const initial = await data.findBatch(tx, batchId);
        ensure(
          initial?.workshopId === actor.workshopId,
          404,
          'NOT_FOUND',
          'Không tìm thấy lô của xưởng bạn.',
        );
        if (initial.allocationId) {
          const a = await data.findAllocation(tx, initial.allocationId);
          await data.touchOrder(tx, a!.orderId);
        }
        await data.touchBatch(tx, batchId);
        const body = milestoneInput.parse(input);
        ensure(
          new Date(body.occurredAt).getTime() <= Date.now() + 60000,
          422,
          'DATE_INVALID',
          'Mốc minh chứng không được ở tương lai.',
        );
        await verifyAssets(tx, actor.id, body.photoIds, true);
        const previous = milestoneId ? await data.findMilestone(tx, milestoneId) : null;
        if (milestoneId)
          ensure(previous?.batchId === batchId, 404, 'NOT_FOUND', 'Mốc không thuộc lô này.');
        let id = milestoneId;
        if (milestoneId) {
          const count = await data.updateMilestone(
            tx,
            milestoneId,
            (input as z.infer<typeof milestoneUpdate>).expectedVersion,
            { ...body, occurredAt: new Date(body.occurredAt) },
          );
          ensure(count.count, 409, 'MILESTONE_CHANGED', 'Nhật ký đã thay đổi. Hãy tải lại.');
        } else
          id = (
            await data.createMilestone(tx, {
              ...body,
              batchId,
              occurredAt: new Date(body.occurredAt),
            })
          ).id;
        await recordAudit(tx, actor, {
          action: milestoneId ? 'MILESTONE_UPDATED' : 'MILESTONE_ADDED',
          targetType: 'BATCH',
          targetId: batchId,
          workshopId: initial.workshopId,
          reason: milestoneId ? (input as z.infer<typeof milestoneUpdate>).reason : '',
          details: { milestoneId: id, before: previous, after: body },
        });
        return { id };
      });
    },
    async inspect(actor: Actor | null, batchId: string, input: z.infer<typeof inspectionInput>) {
      allowed(actor, 'ADMIN');
      return data.withTransaction(db, async (tx) => {
        const b = await data.findBatch(tx, batchId);
        ensure(b, 404, 'NOT_FOUND', 'Không tìm thấy lô.');
        return recordAudit(tx, actor, {
          action: 'INSPECTION_RECORDED',
          targetType: 'BATCH',
          targetId: b.id,
          workshopId: b.workshopId,
          reason: input.reason,
          details: { result: input.result },
        });
      });
    },
  };
}
