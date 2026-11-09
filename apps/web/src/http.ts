export class ApiError extends Error {
  constructor(
    public code: string,
    message: string,
    public fields?: Record<string, string>,
  ) {
    super(message);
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
  });
  const data = await response.json().catch(() => null);
  if (!response.ok)
    throw new ApiError(
      data?.error?.code ?? 'NETWORK_ERROR',
      data?.error?.message ?? 'Không thể kết nối. Vui lòng thử lại.',
      data?.error?.fields,
    );
  if (data?.csrfToken) csrfToken = data.csrfToken;
  if (path === '/api/auth/logout') csrfToken = '';
  return data as T;
}
export async function collectImages(form: FormData, name: string) {
  const kept = form.getAll(`${name}Keep`).map(String);
  const files = form.getAll(name).filter((f): f is File => f instanceof File && f.size > 0);
  if (kept.length + files.length > 8)
    throw new Error('Mỗi mục tối đa 8 ảnh. Bỏ chọn ảnh cũ nếu cần thay thế.');
  if (!files.length) return kept;
  const upload = new FormData();
  files.forEach((file) => upload.append('images', file));
  const assets = await api<{ id: string }[]>('/api/media', { method: 'POST', body: upload });
  return [...kept, ...assets.map((a) => a.id)];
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
