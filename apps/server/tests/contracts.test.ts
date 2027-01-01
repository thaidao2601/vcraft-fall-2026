import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  quantity,
  profileInput,
  money,
  listQuery,
  requestInput,
  bidInput,
  acceptanceInput,
  batchInput,
  milestoneInput,
} from '@vcraft/contracts';

test('JSON số lượng phải là số nguyên, không ép boolean/null/chuỗi thành số', () => {
  for (const value of [true, false, null, '', '10', 0, -1, 1.5, 1_000_001, NaN]) {
    assert.equal(quantity.safeParse(value).success, false, `Không nhận ${String(value)}`);
  }
  assert.equal(quantity.parse(1), 1);
  assert.equal(quantity.parse(1_000_000), 1_000_000);
});

test('Tọa độ hồ sơ không nhận giá trị trống hoặc boolean thành vị trí 0', () => {
  const profile = {
    name: 'Gốm minh họa',
    representative: 'Người đại diện',
    story: 'Câu chuyện minh họa cho hồ sơ kiểm thử.',
    address: 'Bát Tràng, Hà Nội',
    phone: '0000000000',
    categoryIds: [crypto.randomUUID()],
    photoIds: [crypto.randomUUID()],
    latitude: 20.98,
    longitude: 105.91,
  };
  assert.equal(profileInput.safeParse(profile).success, true);
  for (const field of ['latitude', 'longitude']) {
    for (const value of [null, '', true, '20.98'])
      assert.equal(profileInput.safeParse({ ...profile, [field]: value }).success, false);
  }
});

test('Tiền VND giữ chuỗi nguyên; query phân trang vẫn nhận số từ URL', () => {
  assert.equal(money.parse('999999999999'), '999999999999');
  for (const value of ['0', '-1', '1.5', '1000000000000', 1000])
    assert.equal(money.safeParse(value).success, false);
  assert.equal(listQuery.parse({ page: '2' }).page, 2);
  assert.equal(listQuery.safeParse({ page: '0' }).success, false);
});

test('Yêu cầu, chào và chốt 5.000 cốc giữ đúng kiểu số, giá và ID phiên bản', () => {
  const deadline = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
  const request = {
    title: 'Cốc cho sự kiện',
    specification: 'Cốc 300 ml, men ngà, cùng một quy cách.',
    categoryId: crypto.randomUUID(),
    quantity: 5000,
    unit: 'chiếc',
    deliveryDeadline: deadline,
  };
  assert.equal(requestInput.parse(request).quantity, 5000);
  assert.equal(requestInput.safeParse({ ...request, quantity: '5000' }).success, false);
  const bid = { unitPriceVnd: '60000', offeredQuantity: 3000, promisedDate: deadline, note: '' };
  const revision = crypto.randomUUID();
  assert.equal(bidInput.safeParse(bid).success, false);
  assert.equal(bidInput.parse({ ...bid, expectedRevisionId: null }).expectedRevisionId, null);
  const edit = { ...bid, expectedRevisionId: revision };
  assert.deepEqual(bidInput.parse(edit), edit);
  for (const invalid of [
    { unitPriceVnd: 60000 },
    { offeredQuantity: '3000' },
    { promisedDate: '2026-02-30' },
    { expectedRevisionId: '' },
  ])
    assert.equal(bidInput.safeParse({ ...edit, ...invalid }).success, false);

  const a = { bidId: crypto.randomUUID(), bidRevisionId: revision, quantity: 3000 };
  const b = { bidId: crypto.randomUUID(), bidRevisionId: crypto.randomUUID(), quantity: 2000 };
  assert.deepEqual(acceptanceInput.parse({ selections: [a, b] }).selections, [a, b]);
  for (const selections of [
    [],
    [{ ...a, bidId: undefined }],
    [{ ...a, bidRevisionId: undefined }],
    [{ ...a, quantity: '3000' }, b],
    [a, { ...b, quantity: 0 }],
    [a, { ...b, quantity: 1999.5 }],
  ])
    assert.equal(acceptanceInput.safeParse({ selections }).success, false);
});

test('Lô có tối đa một phân bổ, mỗi mốc cần ảnh minh chứng', () => {
  const batch = { name: 'Lô cốc', productId: crypto.randomUUID(), quantity: 1000 };
  const allocationId = crypto.randomUUID();
  assert.equal(batchInput.parse(batch).allocationId, null);
  assert.equal(batchInput.parse({ ...batch, allocationId }).allocationId, allocationId);
  assert.equal(batchInput.safeParse({ ...batch, allocationId: [allocationId] }).success, false);
  const milestone = {
    title: 'Tráng men',
    description: 'Ảnh sau khi tráng men.',
    occurredAt: new Date().toISOString(),
  };
  assert.equal(milestoneInput.safeParse({ ...milestone, photoIds: [] }).success, false);
  assert.ok(milestoneInput.safeParse({ ...milestone, photoIds: [crypto.randomUUID()] }).success);
});
