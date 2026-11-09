import { z } from 'zod';
import { short, text, id, money, photos, type AuditView } from './common.ts';
import type { WorkshopView } from './workshops.ts';

export const productInput = z.object({
  name: short,
  description: text,
  categoryId: id,
  unitPriceVnd: money,
  photoIds: photos.refine((a) => a.length > 0, 'Cần ít nhất một ảnh.'),
  isListed: z.boolean().default(true),
});

export const productUpdate = productInput.extend({ expectedVersion: z.number().int().min(0) });

export interface ProductView {
  id: string;
  workshopId: string;
  categoryId: string;
  name: string;
  description: string;
  unitPriceVnd: string;
  photoIds: string[];
  isListed: boolean;
  version: number;
  workshop: WorkshopView;
  category: { id: string; name: string };
  history?: AuditView[];
}
