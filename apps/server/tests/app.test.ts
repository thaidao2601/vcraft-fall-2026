import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { resolve } from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import type {
  Actor,
  AcceptanceInput,
  BidInput,
  RequestView,
  OrderView,
  WorkshopView,
  ProductView,
  BatchView,
  TraceView,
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
    const calendar = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' });
    const dateFromNow = (days: number) => calendar.format(new Date(Date.now() + days * 86400000));
    const deadline = dateFromNow(30);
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
    const offerBody = (offeredQuantity: number, changes?: Partial<BidInput>): BidInput => ({
      unitPriceVnd: '60000',
      offeredQuantity,
      promisedDate: deadline,
      note: 'Cam kết kiểm thử.',
      expectedRevisionId: null,
      ...changes,
    });
    const bid = (client: Client, requestId: string, quantity = 150, changes?: Partial<BidInput>) =>
      client.call<{ id: string }>(
        `/quote-requests/${requestId}/bid`,
        'PUT',
        offerBody(quantity, changes),
      );
    const workshopA = a.actor!.workshopId!;
    const workshopB = b.actor!.workshopId!;
    const selection = (r: RequestView, amounts: Record<string, number>): AcceptanceInput => ({
      selections: Object.entries(amounts).map(([workshopId, quantity]) => {
        const offer = r.bids.find((item) => item.workshopId === workshopId);
        assert.ok(offer?.currentRevision);
        return { bidId: offer.id, bidRevisionId: offer.currentRevision.id, quantity };
      }),
    });
    await t.test('5.000 cốc cho hai xưởng', async (cups) => {
      const split = { [workshopA]: 3000, [workshopB]: 2000 };
      async function openForBids() {
        const id = await sentRequest(5000);
        const invitations = await instance.db.quoteInvitation.findMany({
          where: { requestId: id },
        });
        assert.deepEqual(
          invitations.map((i) => i.workshopId).sort(),
          [workshopA, workshopB].sort(),
        );
        await bid(a, id, 3000);
        await bid(b, id, 2000);
        return buyer.call<RequestView>(`/quote-requests/${id}`);
      }
      const before = await openForBids();
      const requestId = before.id;
      const path = `/quote-requests/${requestId}`;
      async function rejectChoice(body: AcceptanceInput, status: number, code: string) {
        const { error } = await buyer.call<{ error: { code: string } }>(
          path + '/accept',
          'POST',
          body,
          status,
        );
        assert.equal(error.code, code);
        const request = await instance.db.quoteRequest.findUniqueOrThrow({
          where: { id: requestId },
          select: { status: true, order: true },
        });
        assert.deepEqual(request, { status: 'BIDDING', order: null });
        assert.equal(
          await instance.db.allocation.count({
            where: { bidRevision: { bid: { requestId } } },
          }),
          0,
        );
        assert.equal(
          await instance.db.auditEvent.count({
            where: { requestId, action: 'REQUEST_ACCEPTED' },
          }),
          0,
        );
      }

      await cups.test('2.999 + 2.000 → 422 INVALID_ALLOCATION', async () => {
        await rejectChoice(
          selection(before, { [workshopA]: 2999, [workshopB]: 2000 }),
          422,
          'INVALID_ALLOCATION',
        );
      });
      await cups.test('3.001 + 1.999 → 422 CAPACITY_EXCEEDED', async () => {
        await rejectChoice(
          selection(before, { [workshopA]: 3001, [workshopB]: 1999 }),
          422,
          'CAPACITY_EXCEEDED',
        );
      });
      const old = before.bids.find((item) => item.workshopId === workshopA)!;
      const revised = await bid(a, requestId, 3000, {
        expectedRevisionId: old.currentRevision!.id,
        unitPriceVnd: '61000',
      });
      await cups.test('A đổi giá, khách vẫn chọn phiên bản cũ → 409 BID_CHANGED', async () => {
        await rejectChoice(selection(before, split), 409, 'BID_CHANGED');
      });
      await cups.test('3.000 + 2.000 lưu đúng phiên bản, giá và hồ sơ từng xưởng', async () => {
        const fresh = await buyer.call<RequestView>(path);
        const current = fresh.bids.find((item) => item.id === old.id)!;
        assert.equal(current.currentRevision!.id, revised.id);
        assert.notEqual(revised.id, old.currentRevision!.id);
        assert.deepEqual(
          current.revisions.map((r) => r.unitPriceVnd),
          ['61000', '60000'],
        );
        const accepted = await buyer.call<OrderView>(
          path + '/accept',
          'POST',
          selection(fresh, split),
        );
        assert.equal(accepted.status, 'ACCEPTED');
        assert.equal(accepted.request.orderId, accepted.id);
        assert.equal(accepted.totalPriceVnd, '303000000');
        assert.equal(accepted.allocations.length, 2);
        const saved = await instance.db.order.findUniqueOrThrow({
          where: { requestId },
          include: {
            allocations: {
              include: { bidRevision: { include: { bid: true } }, acceptedProfile: true },
            },
          },
        });
        assert.equal(saved.id, accepted.id);
        assert.equal(saved.totalPriceVnd.toString(), accepted.totalPriceVnd);
        assert.equal(saved.allocations.length, 2);
        for (const [workshopId, quantity] of Object.entries(split)) {
          const part = saved.allocations.find((item) => item.workshopId === workshopId)!;
          const offer = fresh.bids.find((item) => item.workshopId === workshopId)!;
          const view = accepted.allocations.find((item) => item.workshopId === workshopId)!;
          assert.equal(part.quantity, quantity);
          assert.equal(view.quantity, quantity);
          assert.equal(part.bidRevision.bid.requestId, requestId);
          assert.equal(part.bidRevision.bid.workshopId, workshopId);
          assert.equal(part.bidRevision.id, offer.currentRevision!.id);
          assert.equal(
            part.bidRevision.unitPriceVnd.toString(),
            workshopId === workshopA ? '61000' : '60000',
          );
          assert.equal(part.acceptedProfile.workshopId, workshopId);
          assert.equal(part.acceptedProfile.status, 'APPROVED');
          assert.equal(view.bidRevision.bidId, offer.id);
          assert.deepEqual(view.bidRevision, offer.currentRevision);
        }
      });
      await cups.test(
        'Hai lần chốt đồng thời trên yêu cầu mới → một đơn, một ORDER_ACCEPTED',
        async () => {
          const request = await openForBids();
          assert.equal(request.orderId, null);
          const choice = selection(request, split);
          const accept = () =>
            buyer.call<OrderView>(`/quote-requests/${request.id}/accept`, 'POST', choice);
          const [first, second] = await Promise.all([accept(), accept()]);
          assert.equal(first.id, second.id);
          const orders = await instance.db.order.findMany({
            where: { requestId: request.id },
            select: { id: true, allocations: { select: { workshopId: true, quantity: true } } },
          });
          assert.equal(orders.length, 1);
          assert.equal(orders[0]!.id, first.id);
          assert.equal(orders[0]!.allocations.length, 2);
          assert.deepEqual(
            Object.fromEntries(orders[0]!.allocations.map((p) => [p.workshopId, p.quantity])),
            split,
          );
          assert.equal(
            await instance.db.auditEvent.count({
              where: { orderId: first.id, action: 'ORDER_ACCEPTED' },
            }),
            1,
          );
        },
      );
    });

    let order: OrderView;
    await t.test(
      'Báo giá riêng, phiên bản, giới hạn từng xưởng và hai lần chốt đồng thời',
      async () => {
        const id = await sentRequest();
        await outsider.call(`/quote-requests/${id}`, 'GET', undefined, 404);
        const bidPath = `/quote-requests/${id}/bid`;
        const denied = await pending.call(bidPath, 'PUT', offerBody(200), 404);
        assert.equal(denied.error.code, 'NOT_FOUND');
        for (const promisedDate of [dateFromNow(-1), dateFromNow(31)]) {
          const invalid = await a.call(bidPath, 'PUT', offerBody(150, { promisedDate }), 422);
          assert.equal(invalid.error.code, 'DATE_INVALID');
        }
        await bid(a, id, 150, { promisedDate: dateFromNow(0) });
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
        const aBid = before.bids.find((x) => x.workshopId === workshopA)!;
        const edit = { expectedRevisionId: aBid.currentRevision!.id };
        await bid(a, id, 180, edit);
        const stale = await a.call(bidPath, 'PUT', offerBody(200, edit), 409);
        assert.equal(stale.error.code, 'BID_CHANGED');
        const halves = { [workshopA]: 100, [workshopB]: 100 };
        await buyer.call(`/quote-requests/${id}/accept`, 'POST', selection(before, halves), 409);
        const fresh = await buyer.call<RequestView>(`/quote-requests/${id}`);
        await buyer.call(
          `/quote-requests/${id}/accept`,
          'POST',
          selection(fresh, { [workshopA]: 101, [workshopB]: 100 }),
          422,
        );
        await buyer.call(
          `/quote-requests/${id}/accept`,
          'POST',
          selection(fresh, { [workshopA]: 190, [workshopB]: 10 }),
          422,
        );
        const accepted = await Promise.all([
          buyer.call<OrderView>(`/quote-requests/${id}/accept`, 'POST', selection(fresh, halves)),
          buyer.call<OrderView>(`/quote-requests/${id}/accept`, 'POST', selection(fresh, halves)),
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
        const changedChoice = selection(fresh, halves);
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
    await t.test(
      'PostgreSQL chặn đơn trùng, sai khóa ngoại và Hold/hủy thiếu hoặc thừa đích',
      async () => {
        const { db } = instance;
        const reason = 'Kiểm tra ràng buộc của PostgreSQL.';
        await assert.rejects(
          db.order.create({
            data: { requestId: order.request.id, buyerId: order.buyerId, totalPriceVnd: '1' },
          }),
          { code: 'P2002' },
        );
        await assert.rejects(
          db.hold.create({
            data: { reason, createdBy: admin.actor!.id, orderId: crypto.randomUUID() },
          }),
          { code: 'P2003' },
        );
        for (const target of [{}, { orderId: order.id, allocationId: order.allocations[0]!.id }]) {
          await assert.rejects(
            db.hold.create({
              data: { ...target, reason, createdBy: admin.actor!.id },
            }),
            /hold_one_target/,
          );
          await assert.rejects(
            db.cancellationRequest.create({
              data: { ...target, reason, requesterId: buyer.actor!.id },
            }),
            /cancellation_one_target/,
          );
        }
      },
    );
    await t.test(
      'Dừng yêu cầu chặn chào giá, đề nghị hủy chỉ có hiệu lực khi BQL duyệt',
      async () => {
        const id = await sentRequest(10);
        const target = { kind: 'request', id };
        const reason = 'Kiểm tra lại quy cách trước khi thực hiện.';
        const hold = await admin.call<{ id: string }>('/holds', 'POST', { target, reason }, 201);
        const held = await buyer.call<RequestView>(`/quote-requests/${id}`);
        assert.equal(held.holds[0]!.requestId, id);
        assert.equal(held.holds[0]!.orderId, null);
        assert.equal(held.holds[0]!.allocationId, null);
        assert.equal(
          (await admin.call('/holds', 'POST', { target, reason }, 409)).error.code,
          'ALREADY_HELD',
        );
        const blocked = await a.call(`/quote-requests/${id}/bid`, 'PUT', offerBody(10), 409);
        assert.equal(blocked.error.code, 'TRADE_HELD');
        const cancellation = await buyer.call<{ id: string }>(
          '/cancellation-requests',
          'POST',
          { target, reason },
          201,
        );
        assert.equal(
          (await buyer.call('/cancellation-requests', 'POST', { target, reason }, 409)).error.code,
          'CANCELLATION_PENDING',
        );
        const pending = await buyer.call<RequestView>(`/quote-requests/${id}`);
        assert.equal(pending.status, 'SENT');
        assert.equal(pending.cancellations[0]!.status, 'PENDING');
        await admin.call(`/cancellation-requests/${cancellation.id}/resolve`, 'POST', {
          approved: true,
          reason,
        });
        const cancelled = await buyer.call<RequestView>(`/quote-requests/${id}`);
        assert.equal(cancelled.status, 'CANCELLED');
        assert.equal(cancelled.holds.length, 0);
        assert.ok(
          (await instance.db.hold.findUniqueOrThrow({ where: { id: hold.id } })).releasedAt,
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
        const aa = order.allocations.find((x) => x.workshopId === workshopA)!;
        const ab = order.allocations.find((x) => x.workshopId === workshopB)!;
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
        await b.call(
          '/batches',
          'POST',
          {
            name: 'Lô sai xưởng',
            productId: pb.id,
            allocationId: aa.id,
            quantity: 1,
          },
          404,
        );
        const batchA = await evidence(a, aa.id, pa.id, photoA, 40);
        const incomplete = await a.call(`/allocations/${aa.id}/handover`, 'POST', undefined, 422);
        assert.equal(incomplete.error.code, 'BATCH_QUANTITY_MISMATCH');
        const secondBatch = await evidence(a, aa.id, pa.id, photoA, 60);
        assert.notEqual(batchA.publicCode, secondBatch.publicCode);
        const batches = await instance.db.productionBatch.findMany({
          where: { allocationId: aa.id },
          include: { originProfile: true, product: true, milestones: true },
        });
        assert.equal(batches.length, 2);
        assert.equal(
          batches.reduce((sum, batch) => sum + batch.quantity, 0),
          aa.quantity,
        );
        for (const batch of batches) {
          assert.equal(batch.workshopId, workshopA);
          assert.equal(batch.product.workshopId, workshopA);
          assert.equal(batch.originProfile.workshopId, workshopA);
          assert.equal(batch.originProfile.status, 'APPROVED');
          assert.deepEqual(batch.originProfile.payload, batchA.originProfile);
          assert.deepEqual(batch.milestones[0]!.photoIds, [photoA]);
        }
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
        const tracePath = `/trace/${batchA.publicCode}`;
        const publicBatch = await anon.call<TraceView>(tracePath);
        const ownerTrace = await a.call<TraceView>(tracePath);
        const { allocationId, history, ...publicFields } = ownerTrace;
        assert.equal(allocationId, aa.id);
        assert.ok(history?.some((item) => item.action === 'MILESTONE_ADDED'));
        assert.deepEqual(publicBatch, publicFields);
        assert.deepEqual(await b.call<TraceView>(tracePath), publicBatch);
        assert.deepEqual(await buyer.call<TraceView>(tracePath), publicBatch);
        assert.doesNotMatch(
          JSON.stringify(publicBatch),
          /"(buyerId|buyer|orderId|allocationId|history|unitPriceVnd|totalPriceVnd)":/,
        );
        assert.equal(
          publicBatch.publicUrl,
          `https://vcraft.example/truy-xuat/${batchA.publicCode}`,
        );
        const png = await anon.call<Buffer>(`/trace/${batchA.publicCode}/qr`);
        assert.equal(png.subarray(1, 4).toString(), 'PNG');
        const listed = await anon.call<Page<BatchView>>(`/products/${pa.id}/batches`);
        assert.ok(listed.items.some((item) => item.publicCode === batchA.publicCode));
        assert.ok(listed.items.every((item) => !('allocationId' in item) && !('history' in item)));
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
          (await anon.call<TraceView>(tracePath)).milestones[0]!.title,
          'Hoàn thiện cập nhật',
        );
        await admin.call(`/batches/${batchA.id}/inspect`, 'POST', {
          reason: 'Đã kiểm tra định kỳ, không cần duyệt nhật ký.',
          result: 'OK',
        });
        assert.ok(
          (await a.call<TraceView>(tracePath)).history!.some(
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
      await buyer.call(
        `/quote-requests/${id}/accept`,
        'POST',
        selection(r, { [workshopA]: 100 }),
        409,
      );
      await bid(a, id, 100, { expectedRevisionId: r.bids[0]!.currentRevision!.id });
      r = await buyer.call(`/quote-requests/${id}`);
      const o = await buyer.call<OrderView>(
        `/quote-requests/${id}/accept`,
        'POST',
        selection(r, { [workshopA]: 100 }),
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
            selection(r, { [workshopA]: 100 }),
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
            selection(heldRequest, { [workshopA]: 100 }),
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
          selection(cancelR, { [workshopA]: 100 }),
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
