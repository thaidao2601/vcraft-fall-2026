import { ZodError } from 'zod';
import type { ErrorRequestHandler } from 'express';
import type { Actor, Role } from '@vcraft/contracts';
import { Prisma } from './db.ts';

export class AppError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}
export function ensure(
  condition: unknown,
  status: number,
  code: string,
  message: string,
): asserts condition {
  if (!condition) throw new AppError(status, code, message);
}
export function allowed(actor: Actor | null, ...roles: Role[]): asserts actor is Actor {
  ensure(actor, 401, 'LOGIN_REQUIRED', 'Vui lòng đăng nhập.');
  ensure(
    !roles.length || roles.includes(actor.role),
    403,
    'FORBIDDEN',
    'Bạn không có quyền thực hiện thao tác này.',
  );
}
export const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }
  if (error instanceof ZodError) {
    res.status(422).json({
      error: {
        code: 'INVALID_INPUT',
        message: 'Vui lòng kiểm tra thông tin nhập.',
        fields: Object.fromEntries(error.issues.map((i) => [i.path.join('.'), i.message])),
      },
    });
    return;
  }
  if (error instanceof AppError) {
    res.status(error.status).json({ error: { code: error.code, message: error.message } });
    return;
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    const status =
      error.code === 'P2002' || error.code === 'P2034' ? 409 : error.code === 'P2025' ? 404 : 500;
    res.status(status).json({
      error: {
        code: status === 409 ? 'CONFLICT' : 'DATABASE_ERROR',
        message:
          status === 409
            ? 'Dữ liệu đã thay đổi hoặc đã tồn tại. Vui lòng tải lại và thử lại.'
            : 'Không thể xử lý dữ liệu lúc này.',
      },
    });
    return;
  }
  if (
    [
      'LIMIT_FILE_SIZE',
      'LIMIT_FILE_COUNT',
      'LIMIT_UNEXPECTED_FILE',
      'LIMIT_PART_COUNT',
      'LIMIT_FIELD_COUNT',
    ].includes(error?.code)
  ) {
    res.status(413).json({
      error: { code: 'UPLOAD_LIMIT', message: 'Mỗi lần tối đa 8 ảnh, mỗi ảnh tối đa 5 MB.' },
    });
    return;
  }
  if (error?.type === 'entity.parse.failed' || error?.type === 'entity.too.large') {
    res.status(400).json({
      error: { code: 'INVALID_BODY', message: 'Nội dung yêu cầu không hợp lệ hoặc quá lớn.' },
    });
    return;
  }
  console.error('Unhandled request error', { name: error?.name, code: error?.code });
  res
    .status(500)
    .json({ error: { code: 'INTERNAL_ERROR', message: 'Có lỗi xử lý. Vui lòng thử lại.' } });
};
