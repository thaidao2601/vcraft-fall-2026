import { z } from 'zod';
import {
  short,
  id,
  quantity,
  money,
  photos,
  reasonInput,
  type Role,
  type AuditView,
} from './common.ts';
import type { WorkshopView } from './workshops.ts';
import type { BatchView } from './traceability.ts';

export const requestInput = z.object({
  title: short,
  specification: z.string().trim().min(10).max(6000),
  categoryId: id,
  quantity,
  unit: z.string().trim().min(1).max(30),
  deliveryDeadline: z.iso.date(),
  photoIds: photos.default([]),
});

export const requestUpdate = requestInput.extend({ expectedVersion: z.number().int().min(0) });

export const bidInput = z.object({
  unitPriceVnd: money,
  offeredQuantity: quantity,
  promisedDate: z.iso.date(),
  note: z.string().trim().max(2000),
  expectedRevisionId: id.nullable(),
});

export const acceptanceInput = z.object({
  selections: z
    .array(z.object({ bidId: id, bidRevisionId: id, quantity }))
    .min(1)
    .max(50),
});

export type RequestInput = z.input<typeof requestInput>;
export type BidInput = z.infer<typeof bidInput>;
export type AcceptanceInput = z.infer<typeof acceptanceInput>;

export const allocationAction = z.enum(['start', 'handover', 'receive']);

export const tradeTarget = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('request'), id }),
  z.object({ kind: z.literal('order'), id }),
  z.object({ kind: z.literal('allocation'), id }),
]);

export type TradeTarget = z.infer<typeof tradeTarget>;

export const targetReasonInput = reasonInput.extend({ target: tradeTarget });

export interface RevisionView {
  id: string;
  bidId: string;
  revision: number;
  unitPriceVnd: string;
  offeredQuantity: number;
  promisedDate: string;
  note: string;
  createdAt: string;
}

export interface BidView {
  id: string;
  workshopId: string;
  status: string;
  currentRevision: RevisionView | null;
  revisions: RevisionView[];
  workshop: WorkshopView;
}

export interface HoldView {
  id: string;
  reason: string;
  createdAt: string;
  releasedAt: string | null;
  releaseReason: string | null;
  requestId: string | null;
  orderId: string | null;
  allocationId: string | null;
}

export interface CancellationView {
  id: string;
  reason: string;
  status: string;
  reviewReason: string | null;
  requestId: string | null;
  orderId: string | null;
  allocationId: string | null;
  createdAt: string;
  contextOrderId?: string | null;
  title?: string;
  requester?: { name: string; role: Role };
}

export interface RequestView {
  id: string;
  buyerId: string;
  title: string;
  specification: string;
  categoryId: string;
  quantity: number;
  unit: string;
  deliveryDeadline: string;
  photoIds: string[];
  status: string;
  version: number;
  bids: BidView[];
  holds: HoldView[];
  cancellations: CancellationView[];
  orderId: string | null;
  history?: AuditView[];
}

export interface AllocationView {
  id: string;
  orderId: string;
  workshopId: string;
  quantity: number;
  status: string;
  workshop: WorkshopView;
  bidRevision: RevisionView;
  batches: BatchView[];
  holds: HoldView[];
  cancellations: CancellationView[];
}

export interface OrderView {
  id: string;
  buyerId: string;
  status: string;
  totalPriceVnd?: string;
  request: Omit<RequestView, 'bids' | 'holds' | 'cancellations' | 'history'>;
  allocations: AllocationView[];
  holds: HoldView[];
  cancellations: CancellationView[];
  history?: AuditView[];
}
