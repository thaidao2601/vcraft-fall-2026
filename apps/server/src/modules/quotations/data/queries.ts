import type { Db } from '../../../db.ts';
import type { Prisma } from '../../../generated/prisma/client.ts';
export { withTransaction } from '../../../db.ts';
const workshop = { include: { currentProfile: true } } as const;
const batchInclude = {
  originProfile: true,
  product: { select: { id: true, name: true } },
  milestones: { orderBy: { occurredAt: 'asc' } },
} as const;
const requestInclude = {
  invitations: true,
  bids: {
    include: {
      workshop,
      currentRevision: true,
      revisions: { orderBy: { revision: 'desc' }, take: 30 },
    },
  },
  holds: { where: { releasedAt: null } },
  cancellations: true,
  order: { select: { id: true } },
} as const;
const orderInclude = {
  request: true,
  holds: { where: { releasedAt: null } },
  cancellations: true,
  allocations: {
    include: {
      workshop,
      acceptedProfile: true,
      bidRevision: true,
      batches: { include: batchInclude },
      holds: { where: { releasedAt: null } },
      cancellations: true,
    },
  },
} as const;
export const request = (db: Db, id: string) =>
  db.quoteRequest.findUnique({ where: { id }, include: requestInclude });
export const order = (db: Db, id: string) =>
  db.order.findUnique({ where: { id }, include: orderInclude });
export const allocationRoot = (db: Db, id: string) =>
  db.allocation.findUnique({ where: { id }, select: { orderId: true } });
export const listRequests = (db: Db, where: Prisma.QuoteRequestWhereInput, page: number) =>
  db.quoteRequest.findMany({
    where,
    include: requestInclude,
    orderBy: { createdAt: 'desc' },
    skip: (page - 1) * 20,
    take: 21,
  });
export const listOrders = (db: Db, where: Prisma.OrderWhereInput, page: number) =>
  db.order.findMany({
    where,
    include: orderInclude,
    orderBy: { createdAt: 'desc' },
    skip: (page - 1) * 20,
    take: 21,
  });
export const categoryExists = (db: Db, id: string) => db.category.count({ where: { id } });
export const touchRequest = (db: Db, id: string) =>
  db.quoteRequest.update({
    where: { id },
    data: { version: { increment: 1 } },
    select: { id: true },
  });
export const touchOrder = (db: Db, id: string) =>
  db.order.update({ where: { id }, data: { version: { increment: 1 } }, select: { id: true } });
export const createRequest = (db: Db, input: Prisma.QuoteRequestUncheckedCreateInput) =>
  db.quoteRequest.create({ data: input });
export const updateDraft = (
  db: Db,
  id: string,
  version: number,
  input: Prisma.QuoteRequestUncheckedUpdateManyInput,
) =>
  db.quoteRequest.updateMany({
    where: { id, version, status: 'DRAFT' },
    data: { ...input, version: { increment: 1 } },
  });
export const setRequestStatus = (
  db: Db,
  id: string,
  status: 'SENT' | 'BIDDING' | 'ACCEPTED' | 'CANCELLED',
) => db.quoteRequest.update({ where: { id }, data: { status } });
export const eligibleWorkshops = (db: Db, categoryId: string) =>
  db.workshop.findMany({
    where: {
      currentProfile: {
        is: {
          status: 'APPROVED',
          payload: { path: ['categoryIds'], array_contains: [categoryId] },
        },
      },
    },
    include: { currentProfile: true },
  });
export const invite = (db: Db, requestId: string, ids: string[]) =>
  db.quoteInvitation.createMany({
    data: ids.map((workshopId) => ({ requestId, workshopId })),
    skipDuplicates: true,
  });
export async function reviseBid(
  db: Db,
  requestId: string,
  workshopId: string,
  input: { unitPriceVnd: string; offeredQuantity: number; promisedDate: string; note: string },
) {
  const bid = await db.bid.upsert({
    where: { requestId_workshopId: { requestId, workshopId } },
    create: { requestId, workshopId },
    update: {},
  });
  const max = await db.bidRevision.aggregate({
    where: { bidId: bid.id },
    _max: { revision: true },
  });
  const revision = await db.bidRevision.create({
    data: { ...input, bidId: bid.id, revision: (max._max.revision ?? 0) + 1 },
  });
  await db.bid.update({
    where: { id: bid.id },
    data: { currentRevisionId: revision.id, status: 'ACTIVE' },
  });
  return revision;
}
export const withdraw = (db: Db, id: string) =>
  db.bid.update({ where: { id }, data: { status: 'WITHDRAWN' } });
export const findWorkshop = (db: Db, id: string) =>
  db.workshop.findUnique({ where: { id }, include: { currentProfile: true } });
export const createOrder = (db: Db, input: Prisma.OrderUncheckedCreateInput) =>
  db.order.create({ data: input });
export const setAllocation = (
  db: Db,
  id: string,
  input: Prisma.AllocationUpdateManyMutationInput,
) => db.allocation.update({ where: { id }, data: input });
export const allocationStates = (db: Db, orderId: string) =>
  db.allocation.findMany({ where: { orderId }, select: { status: true } });
export const setOrderStatus = (
  db: Db,
  id: string,
  status: 'ACCEPTED' | 'IN_PRODUCTION' | 'DELIVERED' | 'CANCELLED' | 'CLOSED_INCOMPLETE',
) => db.order.update({ where: { id }, data: { status } });
export const createHold = (db: Db, input: Prisma.HoldUncheckedCreateInput) =>
  db.hold.create({ data: input });
export const findHold = (db: Db, id: string) => db.hold.findUnique({ where: { id } });
export const releaseHold = (db: Db, id: string, actorId: string, reason: string) =>
  db.hold.update({
    where: { id },
    data: { releasedAt: new Date(), releasedBy: actorId, releaseReason: reason },
  });
export const closeHolds = (db: Db, where: Prisma.HoldWhereInput, actorId: string, reason: string) =>
  db.hold.updateMany({
    where: { ...where, releasedAt: null },
    data: { releasedAt: new Date(), releasedBy: actorId, releaseReason: reason },
  });
export const createCancellation = (db: Db, input: Prisma.CancellationRequestUncheckedCreateInput) =>
  db.cancellationRequest.create({ data: input });
export const findCancellation = (db: Db, id: string) =>
  db.cancellationRequest.findUnique({ where: { id } });
export const pendingCancellation = (db: Db, where: Prisma.CancellationRequestWhereInput) =>
  db.cancellationRequest.findFirst({ where: { ...where, status: 'PENDING' } });
export async function pendingCancellations(db: Db) {
  const rows = await db.cancellationRequest.findMany({
    where: { status: 'PENDING' },
    orderBy: { createdAt: 'asc' },
    take: 100,
    include: {
      request: { select: { title: true } },
      order: { select: { request: { select: { title: true } } } },
      allocation: {
        select: { orderId: true, order: { select: { request: { select: { title: true } } } } },
      },
    },
  });
  const users = await db.user.findMany({
    where: { id: { in: rows.map((r) => r.requesterId) } },
    select: { id: true, name: true, role: true },
  });
  return rows.map(({ request, order, allocation, ...r }) => ({
    ...r,
    contextOrderId: r.orderId ?? allocation?.orderId ?? null,
    title: request?.title ?? order?.request.title ?? allocation?.order.request.title ?? '',
    requester: users.find((u) => u.id === r.requesterId),
  }));
}
export const decideCancellation = (
  db: Db,
  id: string,
  approved: boolean,
  actorId: string,
  reason: string,
) =>
  db.cancellationRequest.update({
    where: { id },
    data: {
      status: approved ? 'APPROVED' : 'REJECTED',
      reviewedBy: actorId,
      reviewReason: reason,
      reviewedAt: new Date(),
    },
  });
export const adminHistory = (db: Db) =>
  db.auditEvent.findMany({
    orderBy: { createdAt: 'desc' },
    take: 100,
    include: { actor: { select: { name: true, role: true } } },
  });
