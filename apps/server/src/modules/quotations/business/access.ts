import type { Actor, TradeTarget } from '@vcraft/contracts';
import type { Db } from '../../../db.ts';
import { allowed, ensure } from '../../../errors.ts';
import { workshopView, profile, batchView } from '../../../views.ts';
import { history } from '../../../audit.ts';
import * as data from '../data/queries.ts';

export type RequestRecord = NonNullable<Awaited<ReturnType<typeof data.request>>>;
export type OrderRecord = NonNullable<Awaited<ReturnType<typeof data.order>>>;
export const revisionView = (r: NonNullable<RequestRecord['bids'][number]['currentRevision']>) => ({
  ...r,
  unitPriceVnd: r.unitPriceVnd.toString(),
});
export const requestBase = (
  r: Pick<
    RequestRecord,
    | 'id'
    | 'buyerId'
    | 'title'
    | 'specification'
    | 'categoryId'
    | 'quantity'
    | 'unit'
    | 'deliveryDeadline'
    | 'photoIds'
    | 'status'
    | 'version'
  >,
  orderId: string | null,
) => ({
  id: r.id,
  buyerId: r.buyerId,
  title: r.title,
  specification: r.specification,
  categoryId: r.categoryId,
  quantity: r.quantity,
  unit: r.unit,
  deliveryDeadline: r.deliveryDeadline,
  photoIds: r.photoIds,
  status: r.status,
  version: r.version,
  orderId,
});
export function requestView(r: RequestRecord, actor: Actor) {
  return {
    ...requestBase(r, r.order?.id ?? null),
    holds: r.holds,
    cancellations: r.cancellations,
    bids: r.bids
      .filter((b) => actor.role !== 'ARTISAN' || b.workshopId === actor.workshopId)
      .map((b) => ({
        id: b.id,
        workshopId: b.workshopId,
        status: b.status,
        workshop: workshopView(b.workshop),
        currentRevision: b.currentRevision ? revisionView(b.currentRevision) : null,
        revisions: b.revisions.map(revisionView),
      })),
  };
}
export function orderView(o: OrderRecord, actor: Actor) {
  return {
    id: o.id,
    buyerId: o.buyerId,
    status: o.status,
    ...(actor.role !== 'ARTISAN' ? { totalPriceVnd: o.totalPriceVnd.toString() } : {}),
    request: requestBase(o.request, o.id),
    holds: o.holds,
    cancellations: o.cancellations,
    allocations: o.allocations
      .filter((a) => actor.role !== 'ARTISAN' || a.workshopId === actor.workshopId)
      .map((a) => ({
        id: a.id,
        orderId: a.orderId,
        workshopId: a.workshopId,
        quantity: a.quantity,
        status: a.status,
        workshop: { ...workshopView(a.workshop), profile: profile(a.acceptedProfile.payload) },
        bidRevision: revisionView(a.bidRevision),
        batches: a.batches.map((b) => batchView(b, true)),
        holds: a.holds,
        cancellations: a.cancellations,
      })),
  };
}
export async function getRequest(db: Db, actor: Actor, id: string) {
  const r = await data.request(db, id);
  ensure(
    r &&
      (actor.role === 'ADMIN' ||
        r.buyerId === actor.id ||
        (actor.workshopId && r.invitations.some((i) => i.workshopId === actor.workshopId))),
    404,
    'NOT_FOUND',
    'Không tìm thấy yêu cầu.',
  );
  return r;
}
export async function getOrder(db: Db, actor: Actor, id: string) {
  const o = await data.order(db, id);
  ensure(
    o &&
      (actor.role === 'ADMIN' ||
        o.buyerId === actor.id ||
        (actor.workshopId && o.allocations.some((a) => a.workshopId === actor.workshopId))),
    404,
    'NOT_FOUND',
    'Không tìm thấy đơn.',
  );
  return o;
}
export function rootEvent(context: Awaited<ReturnType<typeof lockTrade>>) {
  return context.kind === 'request'
    ? { targetType: 'REQUEST', targetId: context.request.id, requestId: context.request.id }
    : {
        targetType: 'ORDER',
        targetId: context.order.id,
        orderId: context.order.id,
        ...(context.allocation ? { workshopId: context.allocation.workshopId } : {}),
      };
}
export function targetColumns(target: TradeTarget) {
  return target.kind === 'request'
    ? { requestId: target.id }
    : target.kind === 'order'
      ? { orderId: target.id }
      : { allocationId: target.id };
}
export function targetFrom(row: {
  requestId: string | null;
  orderId: string | null;
  allocationId: string | null;
}): TradeTarget {
  return row.requestId
    ? { kind: 'request', id: row.requestId }
    : row.orderId
      ? { kind: 'order', id: row.orderId }
      : { kind: 'allocation', id: row.allocationId! };
}
export async function lockTrade(db: Db, actor: Actor, target: TradeTarget) {
  if (target.kind === 'request') {
    await data.touchRequest(db, target.id);
    const request = await getRequest(db, actor, target.id);
    return { kind: 'request' as const, request };
  }
  const root =
    target.kind === 'allocation'
      ? await data.allocationRoot(db, target.id)
      : { orderId: target.id };
  ensure(root, 404, 'NOT_FOUND', 'Không tìm thấy phần việc.');
  await data.touchOrder(db, root.orderId);
  const order = await getOrder(db, actor, root.orderId);
  const allocation =
    target.kind === 'allocation' ? order.allocations.find((a) => a.id === target.id) : undefined;
  if (target.kind === 'allocation')
    ensure(
      allocation && (actor.role !== 'ARTISAN' || allocation.workshopId === actor.workshopId),
      404,
      'NOT_FOUND',
      'Không tìm thấy phần việc của bạn.',
    );
  return { kind: 'order' as const, order, allocation };
}
export async function syncOrder(db: Db, orderId: string) {
  const states = (await data.allocationStates(db, orderId)).map((a) => a.status);
  const terminal = states.every((s) => s === 'DELIVERED' || s === 'CANCELLED');
  const status = states.every((s) => s === 'DELIVERED')
    ? 'DELIVERED'
    : terminal
      ? states.every((s) => s === 'CANCELLED')
        ? 'CANCELLED'
        : 'CLOSED_INCOMPLETE'
      : states.some((s) => ['IN_PRODUCTION', 'HANDED_OVER', 'DELIVERED'].includes(s))
        ? 'IN_PRODUCTION'
        : 'ACCEPTED';
  return data.setOrderStatus(db, orderId, status);
}
export function readOperations(db: Parameters<typeof data.withTransaction>[0]) {
  return {
    async requests(actor: Actor | null, page: number) {
      allowed(actor);
      const items = await data.listRequests(
        db,
        actor.role === 'ADMIN'
          ? {}
          : actor.role === 'BUYER'
            ? { buyerId: actor.id }
            : { invitations: { some: { workshopId: actor.workshopId ?? '' } } },
        page,
      );
      return {
        items: items.slice(0, 20).map((r) => requestView(r, actor)),
        page,
        hasMore: items.length > 20,
      };
    },
    async request(actor: Actor | null, id: string) {
      allowed(actor);
      const r = await getRequest(db, actor, id);
      return {
        ...requestView(r, actor),
        history: await history(db, 'REQUEST', id, actor, actor.workshopId ?? undefined),
      };
    },
    async orders(actor: Actor | null, page: number) {
      allowed(actor);
      const items = await data.listOrders(
        db,
        actor.role === 'ADMIN'
          ? {}
          : actor.role === 'BUYER'
            ? { buyerId: actor.id }
            : { allocations: { some: { workshopId: actor.workshopId ?? '' } } },
        page,
      );
      return {
        items: items.slice(0, 20).map((o) => orderView(o, actor)),
        page,
        hasMore: items.length > 20,
      };
    },
    async order(actor: Actor | null, id: string) {
      allowed(actor);
      const o = await getOrder(db, actor, id);
      return {
        ...orderView(o, actor),
        history: await history(db, 'ORDER', id, actor, actor.workshopId ?? undefined),
      };
    },
  };
}
