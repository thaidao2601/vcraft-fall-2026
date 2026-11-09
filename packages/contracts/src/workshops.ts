import { z } from 'zod';
import { short, id, photos, reasonInput, type AuditView } from './common.ts';

export const profileInput = z.object({
  name: short,
  representative: short,
  story: z.string().trim().min(20).max(6000),
  address: short,
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  phone: z.string().trim().min(8).max(30),
  categoryIds: z.array(id).min(1).max(12),
  photoIds: photos.refine((a) => a.length > 0, 'Cần ít nhất một ảnh xưởng.'),
  certificateIds: photos.default([]),
});

export type Profile = z.infer<typeof profileInput>;

export const profileSubmission = profileInput.extend({ expectedVersion: z.number().int().min(0) });

export const reviewInput = reasonInput.extend({ approved: z.boolean() });

export const visitInput = z.object({
  visitStatus: z.boolean(),
  openingHours: z.string().trim().max(120),
});

export interface ProfileVersionView {
  id: string;
  revision: number;
  payload: Profile;
  status: string;
  reviewReason: string | null;
  createdAt: string;
}

export interface WorkshopView {
  id: string;
  ownerId: string;
  version: number;
  visitStatus: boolean;
  openingHours: string;
  profile: Profile | null;
  profiles?: ProfileVersionView[];
  history?: AuditView[];
}
