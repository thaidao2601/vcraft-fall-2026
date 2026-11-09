import {
  requestInput,
  type requestUpdate,
  type bidInput,
  type acceptanceInput,
  type Actor,
} from '@vcraft/contracts';
import type { z } from 'zod';
import type { PrismaClient } from '../../../generated/prisma/client.ts';
import { Prisma } from '../../../db.ts';
import { allowed, ensure } from '../../../errors.ts';
import { today, profile } from '../../../views.ts';
import { recordAudit } from '../../../audit.ts';
import { verifyAssets } from '../../media/public.ts';
import { getRequest, orderView } from './access.ts';
import * as data from '../data/queries.ts';

function openRequest(r: NonNullable<Awaited<ReturnType<typeof data.request>>>) {
  ensure(
    ['SENT', 'BIDDING'].includes(r.status),
    409,
    'REQUEST_CLOSED',
    'Yêu cầu chưa gửi hoặc đã kết thúc/chốt.',
  );
  ensure(!r.holds.length, 409, 'TRADE_HELD', 'BQL đang tạm dừng yêu cầu này.');
  ensure(
    r.deliveryDeadline >= today(),
    409,
    'DEADLINE_PASSED',
    'Hạn giao đã qua. Cần tạo yêu cầu mới.',
  );
}
export function requestOperations(db: PrismaClient) {
  return {
    async save(
      actor: Actor | null,
      input: z.infer<typeof requestInput> | z.infer<typeof requestUpdate>,
      id?: string,
    ) {
      allowed(actor, 'BUYER');
      return data.withTransaction(db, async (tx) => {
        const body = requestInput.parse(input);
        ensure(
          body.deliveryDeadline >= today(),
          422,
          'DATE_INVALID',
          'Hạn giao không được ở quá khứ.',
        );
        ensure(
          await data.categoryExists(tx, body.categoryId),
          422,
          'CATEGORY_INVALID',
          'Phân loại không hợp lệ.',
        );
        await verifyAssets(tx, actor.id, body.photoIds);
        let request;
        if (id) {
          const existing = await getRequest(tx, actor, id);
          ensure(existing.buyerId === actor.id, 403, 'FORBIDDEN', 'Chỉ người tạo được sửa.');
          ensure(!existing.holds.length, 409, 'TRADE_HELD', 'Yêu cầu đang bị tạm dừng.');
          const updated = await data.updateDraft(
            tx,
            id,
            (input as z.infer<typeof requestUpdate>).expectedVersion,
            body,
          );
          ensure(updated.count, 409, 'REQUEST_CHANGED', 'Chỉ sửa bản nháp hiện hành. Hãy tải lại.');
          request = (await data.request(tx, id))!;
        } else request = await data.createRequest(tx, { ...body, buyerId: actor.id });
        await recordAudit(tx, actor, {
          action: id ? 'DRAFT_UPDATED' : 'REQUEST_CREATED',
          targetType: 'REQUEST',
          targetId: request.id,
          requestId: request.id,
          details: body,
        });
        return { id: request.id };
      });
    },
    async send(actor: Actor | null, id: string) {
      allowed(actor, 'BUYER');
      return data.withTransaction(db, async (tx) => {
        await data.touchRequest(tx, id);
        const r = await getRequest(tx, actor, id);
        ensure(
          r.buyerId === actor.id && r.status === 'DRAFT',
          409,
          'INVALID_STATE',
          'Chỉ gửi bản nháp của bạn.',
        );
        ensure(!r.holds.length, 409, 'TRADE_HELD', 'Yêu cầu đang bị tạm dừng.');
        ensure(r.deliveryDeadline >= today(), 422, 'DATE_INVALID', 'Hạn giao đã qua.');
        const workshops = await data.eligibleWorkshops(tx, r.categoryId);
        ensure(
          workshops.length,
          409,
          'NO_ARTISANS',
          'Chưa có xưởng đã duyệt phù hợp phân loại. Yêu cầu vẫn là bản nháp.',
        );
        await data.invite(
          tx,
          id,
          workshops.map((w) => w.id),
        );
        await data.setRequestStatus(tx, id, 'SENT');
        await recordAudit(tx, actor, {
          action: 'REQUEST_SENT',
          targetType: 'REQUEST',
          targetId: id,
          requestId: id,
          details: { workshopIds: workshops.map((w) => w.id) },
        });
        return { id, invited: workshops.length };
      });
    },
    async discard(actor: Actor | null, id: string) {
      allowed(actor, 'BUYER');
      return data.withTransaction(db, async (tx) => {
        await data.touchRequest(tx, id);
        const r = await getRequest(tx, actor, id);
        ensure(
          r.buyerId === actor.id && r.status === 'DRAFT' && !r.holds.length,
          409,
          'INVALID_STATE',
          'Chỉ bỏ bản nháp chưa bị tạm dừng. Yêu cầu đã gửi cần BQL xét hủy.',
        );
        await data.setRequestStatus(tx, id, 'CANCELLED');
        await recordAudit(tx, actor, {
          action: 'DRAFT_DISCARDED',
          targetType: 'REQUEST',
          targetId: id,
          requestId: id,
        });
        return { ok: true };
      });
    },
    async bid(actor: Actor | null, requestId: string, input: z.infer<typeof bidInput>) {
      allowed(actor, 'ARTISAN');
      ensure(actor.workshopId, 403, 'WORKSHOP_PENDING', 'Chưa có xưởng hợp lệ.');
      return data.withTransaction(db, async (tx) => {
        await data.touchRequest(tx, requestId);
        const r = await getRequest(tx, actor, requestId);
        openRequest(r);
        const w = await data.findWorkshop(tx, actor.workshopId!);
        ensure(
          w?.currentProfile && profile(w.currentProfile.payload).categoryIds.includes(r.categoryId),
          403,
          'WORKSHOP_PENDING',
          'Xưởng cần được duyệt và đúng chuyên môn.',
        );
        const old = r.bids.find((b) => b.workshopId === w.id);
        ensure(
          (old?.currentRevisionId ?? null) === input.expectedRevisionId,
          409,
          'BID_CHANGED',
          'Báo giá đã thay đổi. Hãy tải lại trước khi sửa.',
        );
        ensure(
          input.promisedDate >= today() && input.promisedDate <= r.deliveryDeadline,
          422,
          'DATE_INVALID',
          'Ngày giao phải từ hôm nay và không muộn hơn hạn khách yêu cầu.',
        );
        const revision = await data.reviseBid(tx, requestId, w.id, {
          unitPriceVnd: input.unitPriceVnd,
          offeredQuantity: input.offeredQuantity,
          promisedDate: input.promisedDate,
          note: input.note,
        });
        if (r.status === 'SENT') await data.setRequestStatus(tx, requestId, 'BIDDING');
        await recordAudit(tx, actor, {
          action: old ? 'BID_REVISED' : 'BID_SUBMITTED',
          targetType: 'REQUEST',
          targetId: requestId,
          requestId,
          workshopId: w.id,
          details: { previousRevision: old?.currentRevisionId, revision },
        });
        return { id: revision.id };
      });
    },
    async withdraw(actor: Actor | null, requestId: string) {
      allowed(actor, 'ARTISAN');
      return data.withTransaction(db, async (tx) => {
        await data.touchRequest(tx, requestId);
        const r = await getRequest(tx, actor, requestId);
        openRequest(r);
        const bid = r.bids.find((b) => b.workshopId === actor.workshopId);
        ensure(
          bid?.status === 'ACTIVE',
          409,
          'NO_ACTIVE_BID',
          'Không có báo giá hiện hành để rút.',
        );
        await data.withdraw(tx, bid.id);
        await recordAudit(tx, actor, {
          action: 'BID_WITHDRAWN',
          targetType: 'REQUEST',
          targetId: requestId,
          requestId,
          workshopId: bid.workshopId,
          details: { bidId: bid.id, revisionId: bid.currentRevisionId },
        });
        return { ok: true };
      });
    },
    async accept(actor: Actor | null, requestId: string, input: z.infer<typeof acceptanceInput>) {
      allowed(actor, 'BUYER');
      const orderId = await data.withTransaction(db, async (tx) => {
        await data.touchRequest(tx, requestId);
        const r = await getRequest(tx, actor, requestId);
        ensure(r.buyerId === actor.id, 403, 'FORBIDDEN', 'Chỉ khách tạo yêu cầu được chốt.');
        if (r.order) {
          const existing = (await data.order(tx, r.order.id))!;
          const normalize = (v: { bidId: string; bidRevisionId: string; quantity: number }[]) =>
            JSON.stringify(
              v
                .map((x) => [x.bidId, x.bidRevisionId, x.quantity])
                .sort((a, b) => String(a[0]).localeCompare(String(b[0]))),
            );
          ensure(
            normalize(
              existing.allocations.map((a) => ({
                bidId: a.bidRevision.bidId,
                bidRevisionId: a.bidRevisionId,
                quantity: a.quantity,
              })),
            ) === normalize(input.selections),
            409,
            'REQUEST_ALREADY_ACCEPTED',
            'Yêu cầu đã được chốt bằng lựa chọn khác.',
          );
          return existing.id;
        }
        openRequest(r);
        ensure(
          new Set(input.selections.map((s) => s.bidId)).size === input.selections.length,
          422,
          'DUPLICATE_BID',
          'Không chọn trùng báo giá.',
        );
        ensure(
          input.selections.reduce((sum, s) => sum + s.quantity, 0) === r.quantity,
          422,
          'INVALID_ALLOCATION',
          'Tổng số lượng chia phải bằng đúng yêu cầu.',
        );
        let total = new Prisma.Decimal(0);
        const allocations = input.selections.map((s) => {
          const b = r.bids.find((bid) => bid.id === s.bidId);
          ensure(
            b && b.status === 'ACTIVE' && b.currentRevision?.id === s.bidRevisionId,
            409,
            'BID_CHANGED',
            'Một báo giá đã thay đổi hoặc được rút. Hãy xem lại trước khi chốt.',
          );
          ensure(
            b.workshop.currentProfile &&
              profile(b.workshop.currentProfile.payload).categoryIds.includes(r.categoryId),
            409,
            'WORKSHOP_INELIGIBLE',
            'Một xưởng không còn đủ điều kiện nhận yêu cầu.',
          );
          ensure(
            s.quantity <= b.currentRevision.offeredQuantity,
            422,
            'CAPACITY_EXCEEDED',
            'Số lượng giao vượt số lượng xưởng đã chào.',
          );
          ensure(
            b.currentRevision.promisedDate >= today() &&
              b.currentRevision.promisedDate <= r.deliveryDeadline,
            409,
            'DATE_INVALID',
            'Ngày giao của báo giá không còn hợp lệ.',
          );
          total = total.add(b.currentRevision.unitPriceVnd.mul(s.quantity));
          return {
            workshopId: b.workshopId,
            bidRevisionId: s.bidRevisionId,
            acceptedProfileId: b.workshop.currentProfileId!,
            quantity: s.quantity,
          };
        });
        ensure(
          new Set(allocations.map((a) => a.workshopId)).size === allocations.length,
          422,
          'DUPLICATE_WORKSHOP',
          'Một xưởng chỉ có một phần phân bổ trong đơn.',
        );
        const o = await data.createOrder(tx, {
          requestId,
          buyerId: actor.id,
          totalPriceVnd: total,
          allocations: { create: allocations },
        });
        await data.setRequestStatus(tx, requestId, 'ACCEPTED');
        await recordAudit(tx, actor, {
          action: 'REQUEST_ACCEPTED',
          targetType: 'REQUEST',
          targetId: requestId,
          requestId,
          details: { orderId: o.id },
        });
        await recordAudit(tx, actor, {
          action: 'ORDER_ACCEPTED',
          targetType: 'ORDER',
          targetId: o.id,
          orderId: o.id,
          details: { allocations, totalPriceVnd: total.toString() },
        });
        return o.id;
      });
      return orderView((await data.order(db, orderId))!, actor);
    },
  };
}
