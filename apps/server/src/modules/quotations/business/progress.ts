import type { Actor } from '@vcraft/contracts';
import type { PrismaClient } from '../../../generated/prisma/client.ts';
import { allowed, ensure } from '../../../errors.ts';
import { recordAudit } from '../../../audit.ts';
import { lockTrade, syncOrder } from './access.ts';
import * as data from '../data/queries.ts';

export function progressOperations(db: PrismaClient) {
  return {
    async advance(
      actor: Actor | null,
      allocationId: string,
      action: 'start' | 'handover' | 'receive',
    ) {
      allowed(actor, ...(action === 'receive' ? (['BUYER'] as const) : (['ARTISAN'] as const)));
      return data.withTransaction(db, async (tx) => {
        const context = await lockTrade(tx, actor, { kind: 'allocation', id: allocationId });
        ensure(
          context.kind === 'order' && context.allocation,
          404,
          'NOT_FOUND',
          'Không tìm thấy phần việc.',
        );
        const { order, allocation } = context;
        ensure(
          action === 'receive'
            ? order.buyerId === actor.id
            : allocation.workshopId === actor.workshopId,
          403,
          'FORBIDDEN',
          'Thao tác không thuộc phần việc của bạn.',
        );
        ensure(
          !order.holds.length && !allocation.holds.length,
          409,
          'TRADE_HELD',
          'Phần việc hoặc toàn đơn đang bị BQL tạm dừng.',
        );
        const states = {
          start: ['ACCEPTED', 'IN_PRODUCTION'],
          handover: ['IN_PRODUCTION', 'HANDED_OVER'],
          receive: ['HANDED_OVER', 'DELIVERED'],
        } as const;
        ensure(
          allocation.status === states[action][0],
          409,
          'INVALID_TRANSITION',
          'Không thể chuyển bước từ trạng thái hiện tại.',
        );
        if (action === 'handover') {
          ensure(
            allocation.batches.length &&
              allocation.batches.reduce((sum, b) => sum + b.quantity, 0) === allocation.quantity,
            422,
            'BATCH_QUANTITY_MISMATCH',
            'Cần các lô liên kết có tổng đúng số lượng phần việc.',
          );
          ensure(
            allocation.batches.every(
              (b) => b.milestones.length && b.milestones.every((m) => m.photoIds.length),
            ),
            422,
            'MILESTONES_REQUIRED',
            'Mỗi lô cần nhật ký và ảnh minh chứng trước bàn giao.',
          );
        }
        await data.setAllocation(tx, allocation.id, {
          status: states[action][1],
          ...(action === 'start'
            ? { startedAt: new Date() }
            : action === 'handover'
              ? { handedOverAt: new Date() }
              : { receivedAt: new Date() }),
        });
        const aggregate = await syncOrder(tx, order.id);
        await recordAudit(tx, actor, {
          action: `ALLOCATION_${states[action][1]}`,
          targetType: 'ORDER',
          targetId: order.id,
          orderId: order.id,
          workshopId: allocation.workshopId,
          details: {
            allocationId,
            from: allocation.status,
            to: states[action][1],
            orderStatus: aggregate.status,
          },
        });
        return { ok: true, orderId: order.id, status: aggregate.status };
      });
    },
  };
}
