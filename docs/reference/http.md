# HTTP interface

Mọi endpoint bắt đầu `/api`; input Zod và kiểu view ở [contracts](../../packages/contracts/src/index.ts). Controller từng module là danh mục thực thi chính xác. Trả JSON camelCase, timestamp ISO 8601; tiền VND là chuỗi số nguyên, ngày giao YYYY-MM-DD.

## Phiên, CSRF và lỗi

`GET /auth/session` trả `{ actor, csrfToken }`, actor null khi chưa đăng nhập. Client gửi cookie cùng origin và `X-CSRF-Token` cho mọi POST/PUT/PATCH/DELETE, kể cả đăng nhập/đăng ký/upload. Sau đăng nhập/đăng ký server đổi phiên và trả token mới. Logout hủy phiên PostgreSQL. Không nhận actor/role/workshopId của người gọi từ payload.

JSON và lỗi `/api` trả `Cache-Control: no-store` để tránh giữ dữ liệu riêng sau khi đổi tài khoản. Handler ảnh công khai/QR đặt cache riêng; ảnh riêng dùng private/no-store. Giới hạn đăng nhập/đăng ký không áp dụng cho đăng xuất. Số lượng/tọa độ trong JSON phải là number; chỉ query page từ URL mới ép chuỗi thành số.

```json
{
  "error": {
    "code": "BID_CHANGED",
    "message": "Một báo giá đã thay đổi hoặc được rút. Hãy xem lại trước khi chốt."
  }
}
```

| HTTP      | Ý nghĩa / phản ứng FE                                                   |
| --------- | ----------------------------------------------------------------------- |
| 401       | Cần đăng nhập                                                           |
| 403       | Sai quyền hoặc CSRF; không tự tăng quyền/thử bỏ token                   |
| 404       | Không có hoặc không được phép biết tài nguyên                           |
| 409       | Trạng thái/phiên bản/Hold đã đổi; tải lại và yêu cầu người dùng xem lại |
| 413       | Upload vượt giới hạn                                                    |
| 415       | File giả/không đọc được/định dạng hoặc pixel không hợp lệ               |
| 422       | Input hoặc ràng buộc nghiệp vụ sai; có `error.fields` nếu lỗi schema    |
| 429       | Quá số lần đăng nhập/đăng ký; chờ rồi thử lại                           |
| 500 / 503 | Lỗi xử lý / DB chưa sẵn sàng; không hiển thị thành công giả             |

Danh sách sản phẩm/tin/RFQ/đơn/lô trả `{ items, page, hasMore }`, 20 bản ghi/trang. Query `page` bắt đầu 1. Danh sách xưởng/pins bản đầu giới hạn 200 xưởng; cần phân trang/tải theo vùng khi vượt quy mô đó. Hàng chờ hồ sơ/lịch sử/đề nghị hủy giới hạn 100; cần xử lý tiếp và tải lại.

## Danh mục endpoint

| Nhóm        | Endpoint                                                      | Quyền / input                                                                                          |
| ----------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Sẵn sàng    | GET /health                                                   | Public; SELECT 1 thành công → status ok, lỗi → 503                                                     |
| Tài khoản   | GET /auth/session, /auth/csrf                                 | Public, tạo token khi cần                                                                              |
| Tài khoản   | POST /auth/register                                           | registerInput: name/email/password, role BUYER hoặc ARTISAN                                            |
| Tài khoản   | POST /auth/login, /auth/logout                                | loginInput / không body; logout cần CSRF                                                               |
| Ảnh         | POST /media                                                   | Đã đăng nhập; multipart field `images`, 1..8 JPEG/PNG/WebP, tối đa 5 MiB/ảnh, 40 MP/ảnh                |
| Ảnh         | GET /media/:id/master hoặc /thumb                             | Public nếu đã công bố; nếu riêng thì chủ/BQL hoặc bên được mời vào RFQ chứa ảnh                        |
| Xưởng       | GET /workshops?categoryId=, /workshops/:id                    | Công khai hồ sơ hiện hành đã duyệt; chủ/BQL được thêm bản chờ/lịch sử                                  |
| Xưởng       | GET /workshops/mine                                           | ARTISAN                                                                                                |
| Xưởng       | POST /workshops/profiles                                      | ARTISAN, profileSubmission có expectedVersion                                                          |
| Xưởng       | PATCH /workshops/visit                                        | ARTISAN, visitInput, tự cập nhật đón khách/giờ                                                         |
| Duyệt       | GET /workshops/reviews                                        | ADMIN, hồ sơ chờ                                                                                       |
| Duyệt       | POST /workshops/profiles/:id/review                           | ADMIN, reviewInput: approved/reason                                                                    |
| Danh mục    | GET /categories                                               | Public                                                                                                 |
| Sản phẩm    | GET /products?categoryId=&workshopId=&q=&page=, /products/:id | Public với sản phẩm trưng bày; chủ/BQL được xem sản phẩm ngừng trưng bày                               |
| Sản phẩm    | GET /products/mine                                            | ARTISAN xem mình, ADMIN xem tất cả                                                                     |
| Sản phẩm    | POST /products, PUT /products/:id                             | Xưởng đã duyệt, productInput / productUpdate có expectedVersion                                        |
| Sản phẩm    | POST /products/:id/inspect                                    | ADMIN, inspectionInput result OK/FOLLOW_UP và reason                                                   |
| Tin         | GET /news?page=, /news/:id                                    | Public chỉ tin công bố; ADMIN cả nháp                                                                  |
| Tin         | POST /news, PUT /news/:id                                     | ADMIN, newsInput / newsUpdate có expectedVersion                                                       |
| RFQ         | GET /quote-requests?page=, /quote-requests/:id                | Buyer sở hữu, xưởng được mời hoặc BQL; xưởng chỉ có báo giá của mình                                   |
| RFQ         | POST /quote-requests, PUT /quote-requests/:id                 | BUYER, requestInput / requestUpdate; chỉ sửa DRAFT                                                     |
| RFQ         | POST /quote-requests/:id/send, /discard                       | Buyer sở hữu; gửi lời mời / bỏ nháp                                                                    |
| Chào giá    | PUT /quote-requests/:id/bid                                   | Xưởng được mời, đã duyệt và đúng chuyên môn; bidInput có expectedRevisionId null hoặc revision hiện có |
| Chào giá    | DELETE /quote-requests/:id/bid                                | Xưởng rút báo giá hiện hành trước chốt; không xóa lịch sử                                              |
| Chốt        | POST /quote-requests/:id/accept                               | Buyer sở hữu, acceptanceInput; tổng đúng RFQ, từng phần không vượt số chào                             |
| Đơn         | GET /orders?page=, /orders/:id                                | Buyer, BQL, xưởng có phần việc; xưởng chỉ nhận allocation/giá phần mình                                |
| Tiến độ     | POST /allocations/:id/start, /handover                        | ARTISAN đúng phần việc; handover cần đủ lô/nhật ký                                                     |
| Tiến độ     | POST /allocations/:id/receive                                 | BUYER sở hữu, xác nhận nhận đủ một lần/phần                                                            |
| Giám sát    | POST /holds, /holds/:id/release                               | ADMIN; targetReasonInput / reasonInput                                                                 |
| Giải trình  | POST /trade-notes                                             | Bên tham gia hoặc BQL, targetReasonInput; vẫn ghi được khi Hold                                        |
| Cờ kiểm tra | POST /trade-flags                                             | ADMIN, targetReasonInput                                                                               |
| Hủy         | POST /cancellation-requests                                   | Buyer/Xưởng đúng phạm vi, targetReasonInput; chưa tự hủy                                               |
| Hủy         | GET /admin/cancellations                                      | ADMIN, hàng chờ có người đề nghị/link về giao dịch                                                     |
| Hủy         | POST /cancellation-requests/:id/resolve                       | ADMIN, reviewInput; không hủy phần đã nhận                                                             |
| Lịch sử     | GET /admin/audit                                              | ADMIN, 100 sự kiện mới nhất                                                                            |
| Lô          | GET /batches?page=                                            | ARTISAN xem mình, ADMIN tất cả                                                                         |
| Lô          | POST /batches                                                 | Xưởng đã duyệt, batchInput, allocationId nullable                                                      |
| Nhật ký     | POST /batches/:id/milestones                                  | Chủ xưởng, milestoneInput, ít nhất một ảnh                                                             |
| Nhật ký     | PUT /batches/:id/milestones/:milestoneId                      | Chủ xưởng, milestoneUpdate có expectedVersion/reason; công bố ngay                                     |
| Kiểm tra    | POST /batches/:id/inspect                                     | ADMIN, inspectionInput                                                                                 |
| Truy xuất   | GET /products/:id/batches?page=                               | Public danh sách lô của sản phẩm đang trưng bày                                                        |
| Truy xuất   | GET /trace/:code                                              | Public; chủ/BQL có thêm lịch sử riêng                                                                  |
| QR          | GET /trace/:code/qr                                           | Public PNG 512px, chứa PUBLIC_BASE_URL/truy-xuat/:code                                                 |

## Ví dụ phối hợp FE/BE

### Chốt 5.000 cốc với hai xưởng

Chạy tự động các ca dưới đây bằng `npm run db:test:prepare` rồi `npm test`. [Nhóm 5.000 cốc](../../apps/server/tests/app.test.ts) dùng HTTP thật trên DB `_test`. [Contract giao dịch](../../packages/contracts/src/quotations.ts) và [form báo giá](../../apps/web/src/features/quotations/Requests.tsx) dùng chung `RequestInput`, `BidInput` và `AcceptanceInput`.

Để thử từng bước trên **dev**, chạy `npm run dev` sau khi [nạp dữ liệu mẫu](../guides/development.md). Đăng nhập khách `buyer`, xưởng A `moc` và xưởng B `lam` theo [README](../../README.md) trong ba hồ sơ trình duyệt tách cookie. Dùng Console trên trang Vite của từng tài khoản. Các đoạn JS dùng [api](../../apps/web/src/http.ts) để gửi JSON, cookie và CSRF. Cách thử thủ công tạo yêu cầu mới, giữ nguyên yêu cầu demo 3.000 cốc.

**1. Khách tạo và gửi yêu cầu.** `GET /api/categories` trả mảng `{ id, name }`. Dùng phân loại cả hai xưởng đã duyệt cùng đăng ký. `POST /api/quote-requests` trả `201 { id }`. Gửi tiếp `POST /api/quote-requests/:id/send` không cần body, nhận `200 { id, invited }`. Trên DB demo mới `invited` bằng 2. Gửi `requestId` cho hai xưởng trong ví dụ này.

```js
const { api } = await import('/src/http.ts');
const categories = await api('/api/categories');
const category = categories.find((c) => c.name === 'Cốc & đồ uống');
const calendar = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' });
const deliveryDeadline = calendar.format(new Date(Date.now() + 30 * 86400000));
const { id: requestId } = await api('/api/quote-requests', {
  method: 'POST',
  body: {
    title: 'Cốc cho sự kiện',
    specification: 'Cốc 300 ml, men ngà, cùng một quy cách.',
    categoryId: category.id,
    quantity: 5000,
    unit: 'chiếc',
    deliveryDeadline,
    photoIds: [],
  },
});
const path = `/api/quote-requests/${requestId}`;
const sent = await api(path + '/send', { method: 'POST' });
console.log(requestId, sent.invited);
```

**2. Mỗi xưởng chào lần đầu.** Trong mỗi phiên xưởng, nhập ID vừa nhận khi được hỏi. Cũng có thể tìm `items[].id` trong `GET /api/quote-requests`. Mỗi xưởng chỉ đọc báo giá của mình. `promisedDate` nằm trong đoạn từ hôm nay đến `deliveryDeadline`, tính cả hai đầu theo lịch Việt Nam. Ví dụ dùng đúng ngày cuối. `expectedRevisionId` bắt buộc, bằng `null` khi chưa có phiên bản.

```js
const { api } = await import('/src/http.ts');
const { actor } = await api('/api/auth/session');
const path = `/api/quote-requests/${prompt('ID yêu cầu của khách').trim()}`;
const request = await api(path);
const offer = {
  unitPriceVnd: '60000',
  offeredQuantity: actor.email === 'moc@vcraft.local' ? 3000 : 2000,
  promisedDate: request.deliveryDeadline,
  note: 'Men ngà theo mẫu.',
  expectedRevisionId: null,
};
const first = await api(path + '/bid', { method: 'PUT', body: offer });
console.log(actor.workshopId, first.id);
```

`PUT /api/quote-requests/:id/bid` trả `200 { id }` với **ID phiên bản**. Khách lấy **ID báo giá** từ `bids[].id`. Đơn giá là chuỗi 1–12 chữ số, lớn hơn 0, không có dấu phân cách hay số 0 ở đầu. Số lượng là số nguyên JSON từ 1 đến 1.000.000.

**3. Khách đọc báo giá và thử hai lỗi số lượng.** Nhập hai `workshopId` ở bước 2. Trên giao diện, lấy ID ngay từ dòng xưởng mà khách chọn. Lưu cặp `bid.id` và `bid.currentRevision.id` của phiên bản đang hiển thị. Chỉ chọn `ACTIVE`, từ 1 đến 50 báo giá khác nhau.

```js
const workshopA = prompt('workshopId của xưởng A').trim();
const workshopB = prompt('workshopId của xưởng B').trim();
const before = await api(path);
const choice = (snapshot, qtyA, qtyB) => {
  const select = (workshopId, quantity) => {
    const bid = snapshot.bids.find((b) => b.workshopId === workshopId && b.status === 'ACTIVE');
    if (!bid?.currentRevision) throw new Error('Cần báo giá còn hiệu lực của xưởng.');
    return { bidId: bid.id, bidRevisionId: bid.currentRevision.id, quantity };
  };
  return { selections: [select(workshopA, qtyA), select(workshopB, qtyB)] };
};
const accept = (body) => api(path + '/accept', { method: 'POST', body });
const showError = (e) => console.log(e.code, e.message);
await accept(choice(before, 2999, 2000)).catch(showError);
await accept(choice(before, 3001, 1999)).catch(showError);
```

**4. Xưởng A sửa báo giá.** Chạy ở phiên A sau khi khách đã đọc bước 3. Dùng `currentRevision.id` của bản xưởng đang chỉnh sửa. Sau khi rút, chào lại cũng phải gửi ID phiên bản gần nhất. Nếu bị `409 BID_CHANGED` khi sửa, tải lại và đối chiếu thay đổi trước khi gửi lại.

```js
const mine = (await api(path)).bids.find((b) => b.workshopId === actor.workshopId);
const revised = await api(path + '/bid', {
  method: 'PUT',
  body: { ...offer, unitPriceVnd: '61000', expectedRevisionId: mine.currentRevision.id },
});
console.log(mine.id, revised.id);
```

**5. Khách thử chốt bản cũ rồi xem lại.** `POST /api/quote-requests/:id/accept` với bản cũ trả `409 BID_CHANGED`. Hiển thị lỗi, bỏ lựa chọn cũ và để khách bấm **Tải báo giá mới**. Đối chiếu lại ngày, đơn giá và giới hạn trước khi xác nhận. Không tự gửi lại bằng ID mới.

```js
await accept(choice(before, 3000, 2000)).catch(showError);
const fresh = await api(path);
console.table(fresh.bids.map((b) => ({ workshopId: b.workshopId, ...b.currentRevision })));
```

**6. Chỉ chạy sau khi khách đã đồng ý giá mới.** Body gồm `selections`, mỗi dòng chỉ cần `bidId`, `bidRevisionId` và `quantity`. Server tính tiền. Chốt lặp cùng lựa chọn trả cùng ID đơn dù thứ tự dòng khác. Chốt bằng lựa chọn khác trả `409 REQUEST_ALREADY_ACCEPTED`.

```js
const order = await accept(choice(fresh, 3000, 2000));
console.log(order.id, order.totalPriceVnd, order.allocations);
```

Phản hồi `200 OrderView` dưới đây đã lược trường và thay UUID bằng ký hiệu. `GET /api/orders/:id` cho phép đọc lại đơn. Xưởng chỉ thấy phần của mình và không nhận `totalPriceVnd`.

```json
{
  "id": "<orderId>",
  "status": "ACCEPTED",
  "totalPriceVnd": "303000000",
  "allocations": [
    {
      "workshopId": "<A>",
      "quantity": 3000,
      "bidRevision": { "bidId": "<bidA>", "id": "<A-lần-2>", "unitPriceVnd": "61000" }
    },
    {
      "workshopId": "<B>",
      "quantity": 2000,
      "bidRevision": { "bidId": "<bidB>", "id": "<B-lần-1>", "unitPriceVnd": "60000" }
    }
  ]
}
```

### Lỗi khi chốt

Bảng ghi đúng `error.code` và `error.message` của từng phản hồi. [ApiError](../../apps/web/src/http.ts) đưa hai trường này ra `e.code` và `e.message`. Ba lỗi đều giữ yêu cầu ở `BIDDING`, chưa tạo đơn hay phân bổ.

| HTTP và `error.code`     | `error.message`                                                    | Cách xử lý trên FE                                      |
| ------------------------ | ------------------------------------------------------------------ | ------------------------------------------------------- |
| 422 `INVALID_ALLOCATION` | Tổng số lượng chia phải bằng đúng yêu cầu.                         | Hiện 4.999/5.000, thêm 1 chiếc cho A                    |
| 422 `CAPACITY_EXCEEDED`  | Số lượng giao vượt số lượng xưởng đã chào.                         | Đánh dấu dòng A vượt 1, chuyển 1 chiếc từ A sang B      |
| 409 `BID_CHANGED`        | Một báo giá đã thay đổi hoặc được rút. Hãy xem lại trước khi chốt. | Tải lại theo bước 5, yêu cầu khách chọn và xác nhận lại |

Khi gặp `422 INVALID_INPUT`, dùng `error.fields` để đánh dấu ô sai, ví dụ `selections.0.quantity`. Với `DATE_INVALID`, sửa ngày khi chào (422) hoặc xem lại cam kết đã quá hạn khi chốt (409). Với `409 TRADE_HELD`, hiển thị lý do tạm dừng. Với `409 REQUEST_ALREADY_ACCEPTED`, tải yêu cầu và mở `orderId` hiện có. Xưởng chờ duyệt không có lời mời nên truy cập yêu cầu đó trả `404 NOT_FOUND`.

### Truy xuất lô và quyền xem

Lấy `publicCode` từ `GET /api/products/:id/batches` trong `items[]` hoặc từ kết quả `POST /api/batches` của chủ xưởng. Gọi `GET /api/trace/:code` với cùng mã trong hai phiên. [TraceView](../../packages/contracts/src/traceability.ts) thêm `publicUrl` vào dữ liệu lô. Đây là đường dẫn trang QR. `GET /api/trace/:code/qr` trả ảnh PNG.

| Phiên                                           | Phản hồi                                                                                                                               |
| ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Vãng lai, khách kể cả người mua đơn, xưởng khác | Lô, số lượng, `originProfile`, `product`, `milestones` và `publicUrl`. Không có dữ liệu khách, giá, đơn, `allocationId` hoặc `history` |
| Chủ xưởng, BQL                                  | Thêm `allocationId` (null nếu lô độc lập) và `history` theo quyền. Lô của đơn có ID phân bổ thật                                       |

Ví dụ đích dùng chung cho tạm dừng, giải trình và hủy là `{"target":{"kind":"allocation","id":"<UUID>"},"reason":"Kiểm tra minh chứng của phần việc."}`. Xem [phạm vi áp dụng](../architecture/data-model.md#phạm-vi-tạm-dừng-và-hủy) cho `request`, `order` và `allocation`.
