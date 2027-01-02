import assert from 'node:assert/strict';
import { test } from 'node:test';
import { api, ApiError, collectImages, FieldErrors, imageProblem } from '../src/http.ts';

const photo = new File(['ảnh'], 'xuong.webp', { type: 'image/webp' });

test('Giới hạn tính cả ảnh đã giữ, không bỏ qua tệp trống do người dùng chọn', async () => {
  assert.equal(imageProblem([photo], 7), undefined);
  assert.match(imageProblem([photo], 8)!, /8 ảnh/);
  assert.match(imageProblem([new File(['ghi chú'], 'ghi-chu.txt')], 0)!, /JPEG/);
  const large = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'lon.png', { type: 'image/png' });
  assert.match(imageProblem([large], 0)!, /5 MiB/);

  const data = new FormData();
  data.append('photos', new File([], 'trong.jpg', { type: 'image/jpeg' }));
  await assert.rejects(
    collectImages(data, 'photos'),
    (error) => error instanceof FieldErrors && error.fields.photos.includes('tệp trống'),
  );
});

test('Chỉ giữ ảnh đã lưu khi ô chọn tệp rỗng và không gọi API', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch');
  const data = new FormData();
  data.append('photosKeep', 'anh-cu');
  data.append('photos', new File([], ''));
  assert.deepEqual(await collectImages(data, 'photos'), ['anh-cu']);
  assert.equal(fetch.mock.callCount(), 0);
});

test('Gửi các tệp qua trường images và ghép ID theo thứ tự cho từng nhóm', async (t) => {
  const data = new FormData();
  data.append('certificatesKeep', 'cu');
  data.append('photos', photo);
  data.append('certificates', new File(['ảnh'], 'mot.png', { type: 'image/png' }));
  data.append('certificates', photo);
  const sent: string[][] = [];
  t.mock.method(globalThis, 'fetch', async (path: string, init: RequestInit) => {
    if (path === '/api/auth/session') return Response.json({ csrfToken: 'test' });
    assert.equal(path, '/api/media');
    assert.equal(init.method, 'POST');
    assert.ok(init.body instanceof FormData);
    sent.push(init.body.getAll('images').map((file) => (file as File).name));
    return Response.json([{ id: 'moi-1' }, { id: 'moi-2' }], { status: 201 });
  });
  assert.deepEqual(await collectImages(data, 'certificates'), ['cu', 'moi-1', 'moi-2']);
  assert.deepEqual(sent, [['mot.png', 'xuong.webp']]);
});

test('Gắn lỗi tải ảnh đúng trường và dừng khi máy chủ trả thiếu ID', async (t) => {
  const data = new FormData();
  data.append('photos', photo);
  const responses = [
    Response.json(
      { error: { code: 'IMAGE_FORMAT', message: 'Ảnh sai định dạng.' } },
      { status: 415 },
    ),
    Response.json([], { status: 201 }),
  ];
  t.mock.method(globalThis, 'fetch', async (path: string) =>
    path === '/api/auth/session' ? Response.json({ csrfToken: 'test' }) : responses.shift(),
  );
  for (const message of ['Ảnh sai định dạng', 'chưa xác nhận đủ ảnh']) {
    await assert.rejects(
      collectImages(data, 'photos'),
      (error) => error instanceof FieldErrors && error.fields.photos.includes(message),
    );
  }
});

test('Phản hồi thành công thiếu JSON không được coi là đã lưu', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response('<html></html>'));
  await assert.rejects(api('/api/auth/session'), ApiError);
});
