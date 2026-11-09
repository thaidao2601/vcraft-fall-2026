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

Tạo RFQ rồi gửi (thay UUID mẫu bằng ID lấy từ categories):

```json
{
  "title": "Cốc cho sự kiện",
  "specification": "Cốc 300 ml, men ngà, cùng một quy cách.",
  "categoryId": "<category UUID>",
  "quantity": 3000,
  "unit": "chiếc",
  "deliveryDeadline": "2026-12-20",
  "photoIds": []
}
```

`POST /quote-requests` trả `{id}`; sau `POST /quote-requests/:id/send` xưởng được mời đọc RFQ rồi `PUT /quote-requests/:id/bid`:

```json
{
  "unitPriceVnd": "60000",
  "offeredQuantity": 2000,
  "promisedDate": "2026-12-18",
  "note": "Men ngà theo mẫu.",
  "expectedRevisionId": null
}
```

Khi sửa, expectedRevisionId phải đúng currentRevision.id đã đọc. Buyer đọc lại báo giá và gửi chốt:

```json
{
  "selections": [
    { "bidId": "<bid A>", "bidRevisionId": "<revision A>", "quantity": 2000 },
    { "bidId": "<bid B>", "bidRevisionId": "<revision B>", "quantity": 1000 }
  ]
}
```

Trả OrderView. Không gửi giá/tổng/status. Chốt lặp đúng lựa chọn trả cùng đơn; lựa chọn khác hoặc revision đã đổi trả 409. Nếu BID_CHANGED, tải lại để khách xem và chọn lại, không tự dùng giá mới.

Ví dụ target dùng chung Hold/giải trình/hủy: `{"target":{"kind":"allocation","id":"<UUID>"},"reason":"Nội dung ít nhất năm ký tự."}`. kind là request/order/allocation; BQL không được sửa hộ giá/số lượng qua các endpoint này.
