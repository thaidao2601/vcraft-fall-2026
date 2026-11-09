import { z } from 'zod';

export const id = z.uuid();

export const role = z.enum(['BUYER', 'ARTISAN', 'ADMIN']);

export type Role = z.infer<typeof role>;

export interface Actor {
  id: string;
  name: string;
  email: string;
  role: Role;
  workshopId: string | null;
}

export const short = z.string().trim().min(2).max(160);

export const text = z.string().trim().min(1).max(6000);

export const quantity = z.number().int().min(1).max(1_000_000);

export const money = z
  .string()
  .regex(/^[1-9]\d{0,11}$/, 'Nhập số nguyên VND lớn hơn 0, tối đa 12 chữ số.');

export const photos = z
  .array(id)
  .max(8)
  .transform((value) => [...new Set(value)]);

export const reasonInput = z.object({ reason: z.string().trim().min(5).max(2000) });

export const inspectionInput = reasonInput.extend({ result: z.enum(['OK', 'FOLLOW_UP']) });

export const listQuery = z.object({
  page: z.coerce.number().int().min(1).max(10000).default(1),
  categoryId: id.optional(),
  workshopId: id.optional(),
  q: z.string().trim().max(100).optional(),
});

export interface Page<T> {
  items: T[];
  page: number;
  hasMore: boolean;
}

export interface AuditView {
  id: string;
  action: string;
  reason: string;
  createdAt: string;
  actor: { name: string; role: Role };
  details?: unknown;
}
