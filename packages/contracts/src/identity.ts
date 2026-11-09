import { z } from 'zod';
import { short } from './common.ts';

export const registerInput = z.object({
  name: short,
  email: z.email().toLowerCase(),
  password: z.string().min(10).max(128),
  role: z.enum(['BUYER', 'ARTISAN']),
});

export const loginInput = z.object({
  email: z.email().toLowerCase(),
  password: z.string().min(1).max(128),
});
