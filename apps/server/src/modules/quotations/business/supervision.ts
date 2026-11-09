import type { Actor, targetReasonInput, reviewInput } from '@vcraft/contracts';
import type { z } from 'zod';
import type { PrismaClient } from '../../../generated/prisma/client.ts';
import { allowed, ensure } from '../../../errors.ts';
import { recordAudit } from '../../../audit.ts';
import { lockTrade, rootEvent, syncOrder, targetColumns, targetFrom } from './access.ts';
import * as data from '../data/queries.ts';

export function supervisionOperations(db: PrismaClient) {
  return {
    async hold(actor: Actor | null, input: z.infer<typeof targetReasonInput>) {
      allowed(actor, 'ADMIN');
      return data.withTransaction(db, async (tx) => {
        const c = await lockTrade(tx, actor, input.target);
        const holds =
          c.kind === 'request'
            ? c.request.holds
            : c.allocation
              ? c.allocation.holds
              : c.order.holds;
        const terminal =
          c.kind === 'request'
            ? ['ACCEPTED', 'CANCELLED'].includes(c.request.status)
            : c.allocation
              ? ['DELIVERED', 'CANCELLED'].includes(c.allocation.status)
              : ['DELIVERED', 'CANCELLED', 'CLOSED_INCOMPLETE'].includes(c.order.status);
        ensure(
          !terminal,
          409,
          'INVALID_STATE',
          'Đối tượng đã chốt/kết thúc. Nếu đã có đơn, chọn toàn đơn hoặc phần việc đang xử lý.',
        );
        ensure(!holds.length, 409, 'ALREADY_HELD', 'Phạm vi này đã có lệnh tạm dừng.');
        const hold = await data.createHold(tx, {
          ...targetColumns(input.target),
          createdBy: actor.id,
          reason: input.reason,
        });
        await recordAudit(tx, actor, {
          ...rootEvent(c),
          action: 'HOLD_PLACED',
          reason: input.reason,
          details: { target: input.target, holdId: hold.id },
        });
        return { id: hold.id };
      });
    },
    async release(actor: Actor | null, holdId: string, reason: string) {
      allowed(actor, 'ADMIN');
      return data.withTransaction(db, async (tx) => {
        const initial = await data.findHold(tx, holdId);
        ensure(initial, 404, 'NOT_FOUND', 'Không tìm thấy lệnh dừng.');
        const c = await lockTrade(tx, actor, targetFrom(initial));
        const current = await data.findHold(tx, holdId);
        ensure(current && !current.releasedAt, 409, 'ALREADY_RELEASED', 'Lệnh đã được gỡ.');
        await data.releaseHold(tx, holdId, actor.id, reason);
        await recordAudit(tx, actor, {
          ...rootEvent(c),
          action: 'HOLD_RELEASED',
          reason,
          details: { holdId },
        });
        return { ok: true };
      });
    },
    async note(actor: Actor | null, input: z.infer<typeof targetReasonInput>, flag = false) {
      allowed(actor);
      if (flag) allowed(actor, 'ADMIN');
      return data.withTransaction(db, async (tx) => {
        const c = await lockTrade(tx, actor, input.target);
        await recordAudit(tx, actor, {
          ...rootEvent(c),
          ...(actor.role === 'ARTISAN' ? { workshopId: actor.workshopId! } : {}),
          action: flag
            ? 'TRADE_FLAGGED'
            : actor.role === 'ADMIN'
              ? 'EXPLANATION_REQUESTED'
              : 'EXPLANATION_ADDED',
          reason: input.reason,
          details: { target: input.target },
        });
        return { ok: true };
      });
    },
    async requestCancellation(actor: Actor | null, input: z.infer<typeof targetReasonInput>) {
      allowed(actor, 'BUYER', 'ARTISAN');
      return data.withTransaction(db, async (tx) => {
        const c = await lockTrade(tx, actor, input.target);
        if (c.kind === 'request')
          ensure(
            c.request.buyerId === actor.id && !['ACCEPTED', 'CANCELLED'].includes(c.request.status),
            409,
            'INVALID_STATE',
            'Yêu cầu này đã chốt/hủy hoặc không thuộc bạn. Nghệ nhân có thể rút báo giá chưa chốt.',
          );
        else {
          ensure(
            actor.role === 'BUYER'
              ? c.order.buyerId === actor.id
              : input.target.kind === 'allocation' && c.allocation?.workshopId === actor.workshopId,
            403,
            'FORBIDDEN',
            'Xưởng chỉ được đề nghị hủy phần việc của mình.',
          );
          const parts = c.allocation ? [c.allocation] : c.order.allocations;
          ensure(
            parts.some((a) => !['DELIVERED', 'CANCELLED'].includes(a.status)),
            409,
            'INVALID_STATE',
            'Phạm vi đã kết thúc, không còn phần chưa nhận để hủy.',
          );
        }
        const columns = targetColumns(input.target);
        ensure(
          !(await data.pendingCancellation(tx, columns)),
          409,
          'CANCELLATION_PENDING',
          'Đã có yêu cầu hủy đang chờ BQL.',
        );
        const cancellation = await data.createCancellation(tx, {
          ...columns,
          requesterId: actor.id,
          reason: input.reason,
        });
        await recordAudit(tx, actor, {
          ...rootEvent(c),
          action: 'CANCELLATION_REQUESTED',
          reason: input.reason,
          details: { cancellationId: cancellation.id, target: input.target },
        });
        return { id: cancellation.id };
      });
    },
    async decideCancellation(actor: Actor | null, id: string, input: z.infer<typeof reviewInput>) {
      allowed(actor, 'ADMIN');
      return data.withTransaction(db, async (tx) => {
        const initial = await data.findCancellation(tx, id);
        ensure(initial, 404, 'NOT_FOUND', 'Không tìm thấy yêu cầu hủy.');
        const target = targetFrom(initial);
        const c = await lockTrade(tx, actor, target);
        const current = await data.findCancellation(tx, id);
        ensure(current?.status === 'PENDING', 409, 'ALREADY_REVIEWED', 'Yêu cầu đã được xét.');
        if (input.approved) {
          if (c.kind === 'request') {
            ensure(
              !['ACCEPTED', 'CANCELLED'].includes(c.request.status),
              409,
              'INVALID_STATE',
              'Yêu cầu đã chốt/kết thúc. Hãy xét lại hoặc tạo đề nghị trên đơn.',
            );
            await data.setRequestStatus(tx, c.request.id, 'CANCELLED');
            await data.closeHolds(tx, { requestId: c.request.id }, actor.id, input.reason);
          } else {
            const parts = (c.allocation ? [c.allocation] : c.order.allocations).filter(
              (a) => !['DELIVERED', 'CANCELLED'].includes(a.status),
            );
            ensure(
              parts.length,
              409,
              'INVALID_STATE',
              'Khách đã nhận hoặc các phần đã kết thúc. Không thể hủy phần đã nhận.',
            );
            for (const a of parts.sort((a, b) => a.id.localeCompare(b.id))) {
              await data.setAllocation(tx, a.id, { status: 'CANCELLED' });
              await data.closeHolds(tx, { allocationId: a.id }, actor.id, input.reason);
            }
            const aggregate = await syncOrder(tx, c.order.id);
            if (['CANCELLED', 'CLOSED_INCOMPLETE'].includes(aggregate.status))
              await data.closeHolds(tx, { orderId: c.order.id }, actor.id, input.reason);
          }
        }
        const result = await data.decideCancellation(
          tx,
          id,
          input.approved,
          actor.id,
          input.reason,
        );
        await recordAudit(tx, actor, {
          ...rootEvent(c),
          action: input.approved ? 'CANCELLATION_APPROVED' : 'CANCELLATION_REJECTED',
          reason: input.reason,
          details: { cancellationId: id, target },
        });
        return result;
      });
    },
    async cancellations(actor: Actor | null) {
      allowed(actor, 'ADMIN');
      return data.pendingCancellations(db);
    },
    async audit(actor: Actor | null) {
      allowed(actor, 'ADMIN');
      return data.adminHistory(db);
    },
  };
}
