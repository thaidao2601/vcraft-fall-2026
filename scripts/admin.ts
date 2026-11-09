import { z } from 'zod';
import { config } from '../apps/server/src/config.ts';
import { createDatabase } from '../apps/server/src/db.ts';
import { hashPassword } from '../apps/server/src/security/passwords.ts';

const input = z
  .object({ ADMIN_EMAIL: z.email().toLowerCase(), ADMIN_PASSWORD: z.string().min(12).max(128) })
  .parse(process.env);
const db = createDatabase(config.DATABASE_URL);
try {
  const existing = await db.user.findUnique({ where: { email: input.ADMIN_EMAIL } });
  if (existing)
    throw new Error('Email đã tồn tại. Không thay quyền hoặc mật khẩu của tài khoản hiện có.');
  await db.user.create({
    data: {
      name: 'Ban quản lý',
      email: input.ADMIN_EMAIL,
      role: 'ADMIN',
      passwordHash: await hashPassword(input.ADMIN_PASSWORD),
    },
  });
  console.log('Đã tạo tài khoản BQL. Xóa ADMIN_PASSWORD khỏi môi trường sau khi dùng.');
} finally {
  await db.$disconnect();
}
