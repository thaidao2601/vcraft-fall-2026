export class ApiError extends Error {
  constructor(
    public code: string,
    message: string,
    public fields?: Record<string, string>,
  ) {
    super(message);
  }
}
export class FieldErrors extends Error {
  constructor(public fields: Record<string, string>) {
    super('Vui lòng kiểm tra các trường được đánh dấu.');
  }
}

let csrfToken = '';
export async function api<T>(
  path: string,
  options: { method?: string; body?: unknown; signal?: AbortSignal } = {},
): Promise<T> {
  const method = options.method ?? 'GET';
  if (method !== 'GET' && !csrfToken) await api('/api/auth/session');
  const multipart = options.body instanceof FormData;
  const response = await fetch(path, {
    method,
    credentials: 'same-origin',
    signal: options.signal,
    headers: {
      ...(method !== 'GET' ? { 'X-CSRF-Token': csrfToken } : {}),
      ...(!multipart && options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    body:
      options.body === undefined
        ? undefined
        : multipart
          ? (options.body as FormData)
          : JSON.stringify(options.body),
  }).catch((error) => {
    if (options.signal?.aborted) throw error;
    throw new ApiError('NETWORK_ERROR', 'Không thể kết nối. Kiểm tra mạng và thử lại.');
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data || data.error)
    throw new ApiError(
      data?.error?.code ?? 'NETWORK_ERROR',
      data?.error?.message ?? 'Không nhận được phản hồi hợp lệ. Vui lòng thử lại.',
      data?.error?.fields,
    );
  if (data?.csrfToken) csrfToken = data.csrfToken;
  if (path === '/api/auth/logout') csrfToken = '';
  return data as T;
}
export const imageTypes = ['image/jpeg', 'image/png', 'image/webp'];
export function imageProblem(files: File[], kept: number) {
  if (files.length + kept > 8)
    return 'Chỉ được giữ và chọn tối đa 8 ảnh. Bỏ bớt ảnh đã lưu hoặc chọn lại.';
  for (const file of files) {
    if (!imageTypes.includes(file.type))
      return `“${file.name}” không đúng định dạng. Hãy chọn ảnh JPEG, PNG hoặc WebP.`;
    if (!file.size) return `“${file.name}” là tệp trống. Hãy chọn ảnh khác.`;
    if (file.size > 5 * 1024 * 1024)
      return `“${file.name}” vượt quá 5 MiB. Hãy giảm dung lượng hoặc chọn ảnh khác.`;
  }
}

export async function collectImages(form: FormData, name: string) {
  const kept = form.getAll(`${name}Keep`).map(String);
  const files = form.getAll(name).filter((f): f is File => f instanceof File && !!f.name);
  const problem = imageProblem(files, kept.length);
  if (problem) throw new FieldErrors({ [name]: problem });
  if (!files.length) return kept;
  const upload = new FormData();
  files.forEach((file) => upload.append('images', file));
  try {
    const assets = await api<{ id: string }[]>('/api/media', { method: 'POST', body: upload });
    if (!Array.isArray(assets) || assets.length !== files.length || assets.some((a) => !a.id))
      throw new Error('Máy chủ chưa xác nhận đủ ảnh. Hãy thử lại.');
    return [...kept, ...assets.map((a) => a.id)];
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Vui lòng thử lại.';
    throw new FieldErrors({ [name]: `Không thể tải ảnh lên. ${message}` });
  }
}
export const field = (form: FormData, name: string) => String(form.get(name) ?? '');
export const money = (value?: string | number | bigint) =>
  value === undefined ? '—' : `${new Intl.NumberFormat('vi-VN').format(BigInt(value))} ₫`;
export const date = (value: string) =>
  new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'medium' }).format(
    new Date(value.length === 10 ? `${value}T12:00:00+07:00` : value),
  );
export const dateTime = (value: string) =>
  new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
