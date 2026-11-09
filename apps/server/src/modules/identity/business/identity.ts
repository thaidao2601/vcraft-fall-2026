import type { Actor } from '@vcraft/contracts';
import { loginInput, registerInput } from '@vcraft/contracts';
import type { z } from 'zod';
import type { PrismaClient } from '../../../generated/prisma/client.ts';
import * as data from '../data/queries.ts';
import { checkPassword, hashPassword } from '../../../security/passwords.ts';
import { ensure } from '../../../errors.ts';

const actorView = (u: NonNullable<Awaited<ReturnType<typeof data.findActor>>>): Actor => ({
  id: u.id,
  name: u.name,
  email: u.email,
  role: u.role,
  workshopId: u.workshop?.id ?? null,
});
export function createIdentity(db: PrismaClient) {
  return {
    async actor(id: string) {
      const u = await data.findActor(db, id);
      return u ? actorView(u) : null;
    },
    async register(input: z.infer<typeof registerInput>) {
      const user = await data.createUser(db, {
        name: input.name,
        email: input.email,
        role: input.role,
        passwordHash: await hashPassword(input.password),
      });
      return actorView(user);
    },
    async login(input: z.infer<typeof loginInput>) {
      const user = await data.findCredentials(db, input.email);
      // Keep comparable password work for unknown accounts.
      const dummy = 'scrypt-32768-8-3$00000000000000000000000000000000$' + '0'.repeat(128);
      const valid = await checkPassword(input.password, user?.passwordHash ?? dummy);
      ensure(user && valid, 401, 'LOGIN_FAILED', 'Email hoặc mật khẩu chưa đúng.');
      const full = await data.findActor(db, user.id);
      return actorView(full!);
    },
  };
}
