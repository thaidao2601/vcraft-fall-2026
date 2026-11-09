import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { resolve } from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import type {
  Actor,
  RequestView,
  OrderView,
  WorkshopView,
  ProductView,
  BatchView,
  Page,
  CancellationView,
} from '@vcraft/contracts';

process.env.NODE_ENV = 'test';
await import('../src/config.ts');
const { createApp } = await import('../src/app.ts');
const { hashPassword } = await import('../src/security/passwords.ts');
const testUrl = process.env.TEST_DATABASE_URL;
assert.ok(testUrl, 'Cần TEST_DATABASE_URL riêng trong .env.');
const parsed = new URL(testUrl);
assert.ok(
  ['localhost', '127.0.0.1', 'db'].includes(parsed.hostname) && parsed.pathname.endsWith('_test'),
  'Chỉ chạy trên PostgreSQL local có tên kết thúc _test.',
);

test(
  'vCraft: HTTP + PostgreSQL, phân quyền và toàn bộ giao dịch nhiều xưởng',
  { timeout: 120000 },
  async (t) => {
    const webRoot = resolve('.data/.http-fixture/web');
    await mkdir(webRoot, { recursive: true });
    await writeFile(
      resolve(webRoot, 'index.html'),
      '<!doctype html><html lang="vi"><body>vCraft routing fixture</body></html>',
    );
    const instance = createApp({
      databaseUrl: testUrl,
      mediaRoot: resolve('.data/test-media'),
      publicBaseUrl: 'https://vcraft.example',
      webRoot,
    });
    const server = instance.app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    t.after(async () => {
      await new Promise<void>((done, reject) => server.close((e) => (e ? reject(e) : done())));
      await instance.close();
    });
    const address = server.address();
    assert.ok(address && typeof address !== 'string');
    const base = `http://127.0.0.1:${address.port}`;
    const suffix = crypto.randomUUID();
    const password = 'TestVcraft!2026';

    class Client {
      cookie = '';
      csrf = '';
      actor: Actor | null = null;
      async call<T = any>(
        path: string,
        method = 'GET',
        body?: unknown,
        expected: number | number[] = 200,
        sendCsrf = true,
      ): Promise<T> {
        const response = await fetch(base + '/api' + path, {
          method,
          headers: {
            ...(this.cookie ? { Cookie: this.cookie } : {}),
            ...(sendCsrf && this.csrf ? { 'X-CSRF-Token': this.csrf } : {}),
            ...(body && !(body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
          },
          body:
            body instanceof FormData ? body : body === undefined ? undefined : JSON.stringify(body),
        });
        const setCookie = response.headers.getSetCookie().find((v) => v.startsWith('vcraft.sid='));
        if (setCookie) this.cookie = setCookie.split(';')[0]!;
        const data = response.headers.get('content-type')?.includes('application/json')
          ? await response.json()
          : Buffer.from(await response.arrayBuffer());
        if (response.headers.get('content-type')?.includes('application/json')) {
          assert.equal(response.headers.get('cache-control'), 'no-store');
        }
        assert.equal(response.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
        assert.ok(
          (Array.isArray(expected) ? expected : [expected]).includes(response.status),
          `${method} ${path}: expected ${expected}, got ${response.status}: ${JSON.stringify(data)}`,
        );
        if (data?.csrfToken) this.csrf = data.csrfToken;
        if (data?.actor) this.actor = data.actor;
        return data;
      }
      async register(role: 'BUYER' | 'ARTISAN', name: string) {
        await this.call('/auth/session');
        await this.call(
          '/auth/register',
          'POST',
          { email: `${crypto.randomUUID()}-${suffix}@test.local`, name, password, role },
          201,
        );
        return this;
      }
      async image() {
        const png = await sharp({
          create: { width: 2200, height: 1200, channels: 3, background: '#b08160' },
        })
          .png()
          .toBuffer();
        const f = new FormData();
        f.append('images', new Blob([new Uint8Array(png)], { type: 'image/png' }), 'image.png');
        const assets = await this.call<{ id: string; width: number; height: number }[]>(
          '/media',
          'POST',
          f,
          201,
        );
        assert.equal(assets[0]!.width, 1600);
        return assets[0]!.id;
      }
    }
    const anon = new Client(),
      admin = new Client();
    const adminEmail = `admin-${suffix}@test.local`;
    await instance.db.user.create({
      data: {
        email: adminEmail,
        name: 'BQL test',
        role: 'ADMIN',
        passwordHash: await hashPassword(password),
      },
    });
    await admin.call('/auth/session');
    await admin.call('/auth/login', 'POST', { email: adminEmail, password });
    const buyer = await new Client().register('BUYER', 'Khách A');
    const outsider = await new Client().register('BUYER', 'Khách B');
    const a = await new Client().register('ARTISAN', 'Xưởng A');
    const b = await new Client().register('ARTISAN', 'Xưởng B');
    const pending = await new Client().register('ARTISAN', 'Xưởng C');
    const category = await instance.db.category.create({
      data: { name: `Gốm kiểm thử ${suffix}` },
    });
    const otherCategory = await instance.db.category.create({
      data: { name: `Lụa kiểm thử ${suffix}` },
    });
    const deadline = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
    const photoA = await a.image(),
      photoB = await b.image(),
      photoC = await pending.image();
    const profile = (name: string, photoId: string, version = 0) => ({
      name,
      representative: name,
      story: 'Câu chuyện xưởng phục vụ kiểm thử tích hợp, không phải xưởng thật.',
      address: 'Địa chỉ kiểm thử Bát Tràng',
      latitude: 20.98,
      longitude: 105.91,
      phone: '0000000000',
      categoryIds: [category.id],
      photoIds: [photoId],
      certificateIds: [],
      expectedVersion: version,
    });
    const product = (photoId: string) => ({
      name: 'Cốc kiểm thử',
      description: 'Cốc gốm minh họa cho kiểm thử',
      categoryId: category.id,
      unitPriceVnd: '60000',
      photoIds: [photoId],
      isListed: true,
    });
    let pa: ProductView, pb: ProductView;
    await t.test('CSRF, xác thực, upload thực và cổng duyệt xưởng', async () => {
      await anon.call('/auth/session');
      await anon.call(
        '/auth/register',
        'POST',
        { email: 'admin@attack.local', name: 'Fake Admin', password, role: 'ADMIN' },
        422,
      );
      await buyer.call('/products', 'POST', product(photoA), 403, false);
      await buyer.call('/products', 'POST', product(photoA), 403);
      await pending.call('/products', 'POST', product(photoC), 403);
      await outsider.call(`/media/${photoA}/master`, 'GET', undefined, 404);
      await anon.call(`/media/${photoA}/master`, 'GET', undefined, 404);
      const invalid = new FormData();
      invalid.append(
        'images',
        new Blob(['<svg xmlns="http://www.w3.org/2000/svg"/>'], { type: 'image/png' }),
        'fake.png',
      );
      await a.call('/media', 'POST', invalid, 415);
      const tooMany = new FormData();
      for (let n = 0; n < 9; n++) tooMany.append('images', new Blob(['bad']), 'bad.png');
      await a.call('/media', 'POST', tooMany, 413);
      for (const [client, photoId] of [
        [a, photoA],
        [b, photoB],
        [pending, photoC],
      ] as const) {
        const p = await client.call<{ id: string }>(
          '/workshops/profiles',
          'POST',
          profile(client.actor!.name, photoId),
          201,
        );
        if (client !== pending)
          await admin.call(`/workshops/profiles/${p.id}/review`, 'POST', {
            approved: true,
            reason: 'Đủ thông tin kiểm thử hồ sơ.',
          });
      }
      await a.call('/products', 'POST', product(photoB), 403);
      pa = await a.call('/products', 'POST', product(photoA), 201);
      pb = await b.call('/products', 'POST', product(photoB), 201);
      const thumb = await anon.call<Buffer>(`/media/${photoA}/thumb`);
      assert.equal((await sharp(thumb).metadata()).width, 420);
      assert.ok(!('passwordHash' in admin.actor!));
      await buyer.call('/admin/audit', 'GET', undefined, 403);
      const isolated = new Client();
      await isolated.call('/auth/session');
      await isolated.call('/auth/login', 'POST', { email: adminEmail, password: 'bad' }, 401);
      await isolated.call('/auth/login', 'POST', { email: adminEmail, password });
      const oldCookie = isolated.cookie;
      await isolated.call('/auth/logout', 'POST');
      isolated.cookie = oldCookie;
      assert.equal((await isolated.call('/auth/session')).actor, null);
    });
    await t.test(
      'Hồ sơ thay đổi giữ bản duyệt cũ; bản chờ bị thay không thể được duyệt',
      async () => {
        const old = await a.call<WorkshopView>('/workshops/mine');
        const first = await a.call<{ id: string }>(
          '/workshops/profiles',
          'POST',
          profile('Tên mới chưa duyệt', photoA, old.version),
          201,
        );
        let current = await a.call<WorkshopView>('/workshops/mine');
        assert.equal(
          (await anon.call<WorkshopView>(`/workshops/${old.id}`)).profile!.name,
          old.profile!.name,
        );
        const second = await a.call<{ id: string }>(
          '/workshops/profiles',
          'POST',
          profile('Tên sau thay thế', photoA, current.version),
          201,
        );
        await admin.call(
          `/workshops/profiles/${first.id}/review`,
          'POST',
          { approved: true, reason: 'Bản này đã bị thay thế.' },
          409,
        );
        await admin.call(`/workshops/profiles/${second.id}/review`, 'POST', {
          approved: true,
          reason: 'Duyệt thông tin đại diện mới.',
        });
        current = await a.call<WorkshopView>('/workshops/mine');
        assert.equal(current.profile!.name, 'Tên sau thay thế');
        await a.call('/workshops/visit', 'PATCH', {
          visitStatus: true,
          openingHours: '08:00–17:00',
        });
        assert.equal((await anon.call<WorkshopView>(`/workshops/${old.id}`)).visitStatus, true);
      },
    );
    async function sentRequest(qty = 200, categoryId = category.id) {
      const r = await buyer.call<{ id: string }>(
        '/quote-requests',
        'POST',
        {
          title: 'Đơn kiểm thử ' + crypto.randomUUID(),
          specification: 'Cốc gốm cùng quy cách 300 ml cho sự kiện.',
          categoryId,
          quantity: qty,
          unit: 'chiếc',
          deliveryDeadline: deadline,
          photoIds: [],
        },
        201,
      );
      await buyer.call(`/quote-requests/${r.id}/send`, 'POST');
      return r.id;
    }
    async function bid(
      client: Client,
      requestId: string,
      offeredQuantity = 150,
      expectedRevisionId: string | null = null,
    ) {
      return client.call(`/quote-requests/${requestId}/bid`, 'PUT', {
        unitPriceVnd: '60000',
        offeredQuantity,
        promisedDate: deadline,
        note: 'Cam kết kiểm thử.',
        expectedRevisionId,
      });
    }
    const selection = (r: RequestView, amounts: number[]) => ({
      selections: r.bids.map((bid, index) => ({
        bidId: bid.id,
        bidRevisionId: bid.currentRevision!.id,
        quantity: amounts[index]!,
      })),
    });
    let order: OrderView;
    await t.test(
      'Báo giá riêng, phiên bản, giới hạn từng xưởng và hai lần chốt đồng thời',
      async () => {
        const id = await sentRequest();
        await outsider.call(`/quote-requests/${id}`, 'GET', undefined, 404);
        await pending.call(
          `/quote-requests/${id}/bid`,
          'PUT',
          {
            unitPriceVnd: '50000',
            offeredQuantity: 200,
            promisedDate: deadline,
            note: '',
            expectedRevisionId: null,
          },
          404,
        );
        await bid(a, id);
        await bid(b, id);
        const before = await buyer.call<RequestView>(`/quote-requests/${id}`);
        assert.equal((await a.call<RequestView>(`/quote-requests/${id}`)).bids.length, 1);
        assert.equal((await admin.call<RequestView>(`/quote-requests/${id}`)).bids.length, 2);
        await buyer.call(
          `/quote-requests/${id}`,
          'PUT',
          { ...before, expectedVersion: before.version },
          409,
        );
        const aBid = before.bids.find((x) => x.workshopId === a.actor!.workshopId)!;
        await bid(a, id, 180, aBid.currentRevision!.id);
        await buyer.call(
          `/quote-requests/${id}/accept`,
          'POST',
          selection(before, [100, 100]),
          409,
        );
        const fresh = await buyer.call<RequestView>(`/quote-requests/${id}`);
        await buyer.call(`/quote-requests/${id}/accept`, 'POST', selection(fresh, [101, 100]), 422);
        const cap = fresh.bids.map((bid) => ({
          bidId: bid.id,
          bidRevisionId: bid.currentRevision!.id,
          quantity: bid.workshopId === a.actor!.workshopId ? 190 : 10,
        }));
        await buyer.call(`/quote-requests/${id}/accept`, 'POST', { selections: cap }, 422);
        const accepted = await Promise.all([
          buyer.call<OrderView>(
            `/quote-requests/${id}/accept`,
            'POST',
            selection(fresh, [100, 100]),
          ),
          buyer.call<OrderView>(
            `/quote-requests/${id}/accept`,
            'POST',
            selection(fresh, [100, 100]),
          ),
        ]);
        assert.equal(accepted[0]!.id, accepted[1]!.id);
        order = accepted[0]!;
        assert.equal(await instance.db.order.count({ where: { requestId: id } }), 1);
        assert.equal(
          await instance.db.auditEvent.count({
            where: { orderId: order.id, action: 'ORDER_ACCEPTED' },
          }),
          1,
        );
        assert.equal(order.totalPriceVnd, '12000000');
        const changedChoice = selection(fresh, [100, 100]);
        changedChoice.selections[0]!.bidId = crypto.randomUUID();
        await buyer.call(`/quote-requests/${id}/accept`, 'POST', changedChoice, 409);
        await outsider.call(`/orders/${order.id}`, 'GET', undefined, 404);
        const privateOrder = await a.call<OrderView>(`/orders/${order.id}`);
        assert.equal(privateOrder.allocations.length, 1);
        assert.ok(!('totalPriceVnd' in privateOrder));
        await a.call(`/quote-requests/${id}/bid`, 'DELETE', undefined, 409);
        const draft = await buyer.call<{ id: string }>(
          '/quote-requests',
          'POST',
          {
            title: 'Không có xưởng phù hợp',
            specification: 'Một yêu cầu cho loại chưa có xưởng.',
            categoryId: otherCategory.id,
            quantity: 10,
            unit: 'chiếc',
            deliveryDeadline: deadline,
            photoIds: [],
          },
          201,
        );
        await buyer.call(`/quote-requests/${draft.id}/send`, 'POST', undefined, 409);
        assert.equal(
          (await buyer.call<RequestView>(`/quote-requests/${draft.id}`)).status,
          'DRAFT',
        );
      },
    );
    async function evidence(
      client: Client,
      allocationId: string,
      productId: string,
      photoId: string,
      quantity = 100,
    ) {
      const batch = await client.call<BatchView>(
        '/batches',
        'POST',
        { name: 'Lô gốm kiểm thử', productId, allocationId, quantity },
        201,
      );
      await client.call(
        `/batches/${batch.id}/milestones`,
        'POST',
        {
          title: 'Hoàn thiện',
          description: 'Minh chứng thực hiện lô kiểm thử.',
          occurredAt: new Date().toISOString(),
          photoIds: [photoId],
        },
        201,
      );
      return batch;
    }
    await t.test(
      'Dừng riêng/toàn đơn, đủ lô mới bàn giao, nhận một phần và BQL xét hủy phần còn lại',
      async () => {
        const aa = order.allocations.find((x) => x.workshopId === a.actor!.workshopId)!;
        const ab = order.allocations.find((x) => x.workshopId === b.actor!.workshopId)!;
        const hold = await admin.call<{ id: string }>(
          '/holds',
          'POST',
          { target: { kind: 'allocation', id: aa.id }, reason: 'Kiểm tra riêng phần của xưởng A.' },
          201,
        );
        await a.call(`/allocations/${aa.id}/start`, 'POST', undefined, 409);
        await b.call(`/allocations/${ab.id}/start`, 'POST');
        const whole = await admin.call<{ id: string }>(
          '/holds',
          'POST',
          { target: { kind: 'order', id: order.id }, reason: 'Kiểm tra toàn bộ đơn hàng.' },
          201,
        );
        await admin.call(`/holds/${hold.id}/release`, 'POST', {
          reason: 'Đã rõ phần việc xưởng A.',
        });
        await a.call(`/allocations/${aa.id}/start`, 'POST', undefined, 409);
        await a.call(
          '/trade-notes',
          'POST',
          {
            target: { kind: 'allocation', id: aa.id },
            reason: 'Bổ sung giải trình khi đơn đang tạm dừng.',
          },
          201,
        );
        await admin.call(`/holds/${whole.id}/release`, 'POST', {
          reason: 'Đã xác minh đủ các bên.',
        });
        await a.call(`/allocations/${aa.id}/start`, 'POST');
        await a.call(`/allocations/${aa.id}/handover`, 'POST', undefined, 422);
        await a.call(
          '/batches',
          'POST',
          { name: 'Lô quá số lượng', productId: pa.id, allocationId: aa.id, quantity: 101 },
          422,
        );
        const batchA = await evidence(a, aa.id, pa.id, photoA);
        await a.call(`/allocations/${ab.id}/handover`, 'POST', undefined, 404);
        await a.call(`/allocations/${aa.id}/handover`, 'POST');
        await buyer.call(`/allocations/${aa.id}/receive`, 'POST');
        assert.equal((await buyer.call<OrderView>(`/orders/${order.id}`)).status, 'IN_PRODUCTION');
        await evidence(b, ab.id, pb.id, photoB);
        await b.call(`/allocations/${ab.id}/handover`, 'POST');
        const cancellation = await b.call<{ id: string }>(
          '/cancellation-requests',
          'POST',
          {
            target: { kind: 'allocation', id: ab.id },
            reason: 'Đề nghị hủy toàn phần chưa được khách nhận.',
          },
          201,
        );
        const queue = await admin.call<CancellationView[]>('/admin/cancellations');
        const item = queue.find((x) => x.id === cancellation.id)!;
        assert.equal(item.contextOrderId, order.id);
        assert.equal(item.requester!.name, b.actor!.name);
        await buyer.call(
          `/cancellation-requests/${cancellation.id}/resolve`,
          'POST',
          { approved: true, reason: 'Khách không được tự duyệt.' },
          403,
        );
        await admin.call(`/cancellation-requests/${cancellation.id}/resolve`, 'POST', {
          approved: true,
          reason: 'Đã xem giải trình và đồng ý hủy phần chưa nhận.',
        });
        const final = await buyer.call<OrderView>(`/orders/${order.id}`);
        assert.equal(final.status, 'CLOSED_INCOMPLETE');
        assert.equal(final.allocations.find((x) => x.id === aa.id)!.status, 'DELIVERED');
        assert.equal(final.allocations.find((x) => x.id === ab.id)!.status, 'CANCELLED');
        await buyer.call(
          '/cancellation-requests',
          'POST',
          { target: { kind: 'allocation', id: aa.id }, reason: 'Không thể hủy phần đã nhận.' },
          409,
        );
        await buyer.call(`/allocations/${ab.id}/receive`, 'POST', undefined, 409);
        const publicBatch = await anon.call<BatchView & { publicUrl: string }>(
          `/trace/${batchA.publicCode}`,
        );
        assert.ok(
          !('allocationId' in publicBatch) &&
            !('history' in publicBatch) &&
            !('buyerId' in publicBatch),
        );
        assert.equal(
          publicBatch.publicUrl,
          `https://vcraft.example/truy-xuat/${batchA.publicCode}`,
        );
        const png = await anon.call<Buffer>(`/trace/${batchA.publicCode}/qr`);
        assert.equal(png.subarray(1, 4).toString(), 'PNG');
        assert.equal(
          (await anon.call<Page<BatchView>>(`/products/${pa.id}/batches`)).items[0]!.publicCode,
          batchA.publicCode,
        );
        const ownerTrace = await a.call<BatchView>(`/trace/${batchA.publicCode}`);
        const m = ownerTrace.milestones[0]!;
        await a.call(`/batches/${batchA.id}/milestones/${m.id}`, 'PUT', {
          title: 'Hoàn thiện cập nhật',
          description: m.description,
          occurredAt: m.occurredAt,
          photoIds: m.photoIds,
          expectedVersion: m.version,
          reason: 'Bổ sung nội dung nhật ký sau khi đối soát.',
        });
        assert.equal(
          (await anon.call<BatchView>(`/trace/${batchA.publicCode}`)).milestones[0]!.title,
          'Hoàn thiện cập nhật',
        );
        await admin.call(`/batches/${batchA.id}/inspect`, 'POST', {
          reason: 'Đã kiểm tra định kỳ, không cần duyệt nhật ký.',
          result: 'OK',
        });
        assert.ok(
          (await a.call<BatchView>(`/trace/${batchA.publicCode}`)).history!.some(
            (e) => e.action === 'INSPECTION_RECORDED',
          ),
        );
      },
    );
    await t.test('Rút và chào lại; hoàn tất đủ hàng mới Delivered; cờ giám sát', async () => {
      const id = await sentRequest(100);
      await bid(a, id, 100);
      await a.call(`/quote-requests/${id}/bid`, 'DELETE');
      let r = await buyer.call<RequestView>(`/quote-requests/${id}`);
      await buyer.call(`/quote-requests/${id}/accept`, 'POST', selection(r, [100]), 409);
      await bid(a, id, 100, r.bids[0]!.currentRevision!.id);
      r = await buyer.call(`/quote-requests/${id}`);
      const o = await buyer.call<OrderView>(
        `/quote-requests/${id}/accept`,
        'POST',
        selection(r, [100]),
      );
      await buyer.call(
        '/trade-flags',
        'POST',
        { target: { kind: 'order', id: o.id }, reason: 'Khách không được tạo cờ BQL.' },
        403,
      );
      await admin.call(
        '/trade-flags',
        'POST',
        { target: { kind: 'order', id: o.id }, reason: 'Cờ kiểm tra cho tình huống minh họa.' },
        201,
      );
      const alloc = o.allocations[0]!;
      await a.call(`/allocations/${alloc.id}/start`, 'POST');
      await evidence(a, alloc.id, pa.id, photoA);
      await a.call(`/allocations/${alloc.id}/handover`, 'POST');
      await buyer.call(`/allocations/${alloc.id}/receive`, 'POST');
      assert.equal((await buyer.call<OrderView>(`/orders/${o.id}`)).status, 'DELIVERED');
      assert.ok(
        (await admin.call<any[]>('/admin/audit')).some((e) => e.action === 'TRADE_FLAGGED'),
      );
    });
    await t.test(
      'Tin cộng đồng chỉ BQL xuất bản; dữ liệu và session tồn tại trong PostgreSQL',
      async () => {
        await buyer.call(
          '/news',
          'POST',
          {
            title: 'Tin giả',
            content: 'Nội dung không có quyền đăng.',
            photoIds: [],
            isPublished: true,
          },
          403,
        );
        const n = await admin.call<{ id: string }>(
          '/news',
          'POST',
          {
            title: 'Thông báo kiểm thử',
            content: 'Nội dung cộng đồng đã được đăng bởi BQL.',
            photoIds: [],
            isPublished: false,
          },
          201,
        );
        await anon.call(`/news/${n.id}`, 'GET', undefined, 404);
        await admin.call(`/news/${n.id}`, 'PUT', {
          title: 'Thông báo kiểm thử',
          content: 'Nội dung công khai.',
          photoIds: [],
          isPublished: true,
          expectedVersion: 0,
        });
        assert.equal((await anon.call(`/news/${n.id}`)).isPublished, true);
        assert.ok((await instance.db.session.count()) > 0);
        assert.equal(
          (await instance.db.order.findUnique({ where: { id: order.id } }))!.status,
          'CLOSED_INCOMPLETE',
        );
        assert.equal((await anon.call('/health')).status, 'ok');
      },
    );
    await t.test(
      'Tranh chấp sửa/chốt, dừng/chốt, hủy/nhận đều tương ứng một thứ tự hợp lệ',
      async () => {
        const id = await sentRequest(100);
        await bid(a, id, 100);
        const r = await buyer.call<RequestView>(`/quote-requests/${id}`);
        const oldRevision = r.bids[0]!.currentRevision!.id;
        const [accepted] = await Promise.all([
          buyer.call<OrderView | { error: unknown }>(
            `/quote-requests/${id}/accept`,
            'POST',
            selection(r, [100]),
            [200, 409],
          ),
          a.call(
            `/quote-requests/${id}/bid`,
            'PUT',
            {
              unitPriceVnd: '61000',
              offeredQuantity: 100,
              promisedDate: deadline,
              note: 'Sửa đồng thời',
              expectedRevisionId: oldRevision,
            },
            [200, 409],
          ),
        ]);
        if ('error' in accepted) {
          assert.equal((await buyer.call<RequestView>(`/quote-requests/${id}`)).orderId, null);
        } else {
          assert.equal(accepted.allocations[0]!.bidRevision.id, oldRevision);
          assert.equal(accepted.totalPriceVnd, '6000000');
        }
        const heldId = await sentRequest(100);
        await bid(a, heldId, 100);
        const heldRequest = await buyer.call<RequestView>(`/quote-requests/${heldId}`);
        const [chose, stopped] = await Promise.all([
          buyer.call(
            `/quote-requests/${heldId}/accept`,
            'POST',
            selection(heldRequest, [100]),
            [200, 409],
          ),
          admin.call(
            '/holds',
            'POST',
            {
              target: { kind: 'request', id: heldId },
              reason: 'Dừng để xác minh đồng thời khi khách chốt.',
            },
            [201, 409],
          ),
        ]);
        assert.notEqual('error' in chose, 'error' in stopped);
        const cancelId = await sentRequest(100);
        await bid(a, cancelId, 100);
        const cancelR = await buyer.call<RequestView>(`/quote-requests/${cancelId}`);
        const o = await buyer.call<OrderView>(
          `/quote-requests/${cancelId}/accept`,
          'POST',
          selection(cancelR, [100]),
        );
        const alloc = o.allocations[0]!;
        await a.call(`/allocations/${alloc.id}/start`, 'POST');
        await evidence(a, alloc.id, pa.id, photoA);
        await a.call(`/allocations/${alloc.id}/handover`, 'POST');
        const c = await a.call<{ id: string }>(
          '/cancellation-requests',
          'POST',
          {
            target: { kind: 'allocation', id: alloc.id },
            reason: 'Giải trình xin hủy phần đang chờ nhận.',
          },
          201,
        );
        const [received, cancelled] = await Promise.all([
          buyer.call(`/allocations/${alloc.id}/receive`, 'POST', undefined, [200, 409]),
          admin.call(
            `/cancellation-requests/${c.id}/resolve`,
            'POST',
            { approved: true, reason: 'Đã kiểm tra giải trình, xét trước khi nhận.' },
            [200, 409],
          ),
        ]);
        assert.notEqual('error' in received, 'error' in cancelled);
        const final = await buyer.call<OrderView>(`/orders/${o.id}`);
        assert.equal(final.status, 'error' in received ? 'CANCELLED' : 'DELIVERED');
      },
    );
    await t.test(
      'URL sâu hoạt động từ thư mục ẩn; file thiếu và body JSON sai không trả nhầm HTML',
      async () => {
        const page = await fetch(base + '/san-pham/' + crypto.randomUUID());
        assert.equal(page.status, 200);
        assert.ok((await page.text()).includes('vCraft routing fixture'));
        assert.ok(
          !page.headers.get('content-security-policy')?.includes('upgrade-insecure-requests'),
        );
        assert.equal((await fetch(base + '/missing.js')).status, 404);
        const invalid = await fetch(base + '/api/quote-requests', {
          method: 'POST',
          headers: {
            Cookie: buyer.cookie,
            'X-CSRF-Token': buyer.csrf,
            'Content-Type': 'application/json',
          },
          body: '{',
        });
        assert.equal(invalid.status, 400);
        assert.equal((await invalid.json()).error.code, 'INVALID_BODY');
      },
    );
    await t.test('Giới hạn đăng nhập không chặn đăng xuất và hủy phiên', async () => {
      let limited = false;
      for (let attempt = 0; attempt < 31; attempt++) {
        const result = await anon.call<{ error: { code: string } }>(
          '/auth/login',
          'POST',
          { email: `absent-${suffix}@test.local`, password: 'wrong' },
          [401, 429],
        );
        if (result.error.code === 'RATE_LIMIT') {
          limited = true;
          break;
        }
      }
      assert.equal(limited, true);
      await buyer.call('/auth/logout', 'POST');
      assert.equal((await buyer.call('/auth/session')).actor, null);
    });
  },
);
