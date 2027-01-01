import { z } from 'zod';
import { short, id, quantity, text, photos, type AuditView } from './common.ts';
import type { Profile } from './workshops.ts';

export const batchInput = z.object({
  name: short,
  productId: id,
  allocationId: id.nullable().default(null),
  quantity,
});

export const milestoneInput = z.object({
  title: short,
  description: text,
  occurredAt: z.iso.datetime({ offset: true }),
  photoIds: photos.refine((a) => a.length > 0, 'Cần ảnh minh chứng.'),
});

export const milestoneUpdate = milestoneInput.extend({
  expectedVersion: z.number().int().min(0),
  reason: z.string().trim().min(5).max(2000),
});

export interface MilestoneView {
  id: string;
  title: string;
  description: string;
  occurredAt: string;
  photoIds: string[];
  version: number;
}

export interface BatchView {
  id: string;
  publicCode: string;
  name: string;
  quantity: number;
  workshopId: string;
  productId: string;
  allocationId?: string | null;
  originProfile: Profile;
  product: { id: string; name: string };
  milestones: MilestoneView[];
}

export interface TraceView extends BatchView {
  publicUrl: string;
  history?: AuditView[];
}
