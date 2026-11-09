import { z } from 'zod';
import { short, text, photos } from './common.ts';

export const newsInput = z.object({
  title: short,
  content: text,
  photoIds: photos.default([]),
  isPublished: z.boolean().default(false),
});

export const newsUpdate = newsInput.extend({ expectedVersion: z.number().int().min(0) });

export interface NewsView {
  id: string;
  title: string;
  content: string;
  photoIds: string[];
  isPublished: boolean;
  version: number;
  createdAt: string;
}
