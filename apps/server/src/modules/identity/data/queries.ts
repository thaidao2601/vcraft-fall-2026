import type { PrismaClient } from '../../../generated/prisma/client.ts';
import type { Role } from '@vcraft/contracts';

const publicUser = {
  id: true,
  name: true,
  email: true,
  role: true,
  workshop: { select: { id: true } },
} as const;
export const findActor = (db: PrismaClient, id: string) =>
  db.user.findUnique({ where: { id }, select: publicUser });
export const findCredentials = (db: PrismaClient, email: string) =>
  db.user.findUnique({ where: { email } });
export const createUser = (
  db: PrismaClient,
  input: { name: string; email: string; role: Role; passwordHash: string },
) =>
  db.user.create({
    data: { ...input, ...(input.role === 'ARTISAN' ? { workshop: { create: {} } } : {}) },
    select: publicUser,
  });
