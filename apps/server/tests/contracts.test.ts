import { test } from 'node:test';
import assert from 'node:assert/strict';
import { quantity, profileInput, money, listQuery } from '@vcraft/contracts';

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
