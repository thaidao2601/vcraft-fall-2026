import type { Actor } from '@vcraft/contracts';
import type { Db } from './db.ts';
import { Prisma } from './db.ts';

interface Event {
  action: string;
  targetType: string;
  targetId: string;
  workshopId?: string;
  requestId?: string;
  orderId?: string;
  reason?: string;
  details?: unknown;
}
export function recordAudit(db: Db, actor: Actor, event: Event) {
  return db.auditEvent.create({
    data: {
      ...event,
      actorId: actor.id,
      reason: event.reason ?? '',
      details: JSON.parse(JSON.stringify(event.details ?? {})) as Prisma.InputJsonValue,
    },
  });
}
export async function history(
  db: Db,
  targetType: string,
  targetId: string,
  actor: Actor,
  workshopId?: string,
) {
  const events = await db.auditEvent.findMany({
    where: {
      targetType,
      targetId,
      ...(actor.role === 'ARTISAN' && workshopId
        ? { OR: [{ workshopId }, { workshopId: null }] }
        : {}),
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
    select: {
      id: true,
      action: true,
      reason: true,
      details: true,
      createdAt: true,
      actor: { select: { name: true, role: true } },
    },
  });
  return events.map(({ details, ...event }) =>
    actor.role === 'ADMIN' || event.action === 'INSPECTION_RECORDED'
      ? { ...event, details }
      : event,
  );
}
