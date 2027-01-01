# Mô hình dữ liệu

Tên trường/enum chính xác ở [schema.prisma](../../apps/server/prisma/schema.prisma); SQL bổ sung ở [migrations](../../apps/server/prisma/migrations/). TV2 điều phối migration, TV3 chịu trách nhiệm giao dịch/truy xuất. FE chỉ dùng [contracts](../../packages/contracts/src/index.ts).

## Quan hệ

```mermaid
erDiagram
  User ||--o| Workshop : represents
  Workshop ||--o{ ProfileVersion : submits
  Workshop ||--o{ Product : displays
  Category ||--o{ Product : classifies
  Product ||--o{ ProductionBatch : produces
  ProfileVersion ||--o{ ProductionBatch : identifies_origin
  ProductionBatch ||--o{ ProductionMilestone : records
  User ||--o{ QuoteRequest : creates
  Category ||--o{ QuoteRequest : classifies
  QuoteRequest ||--o{ QuoteInvitation : invites
  Workshop ||--o{ QuoteInvitation : receives
  QuoteRequest ||--o{ Bid : receives
  Workshop ||--o{ Bid : submits
  Bid ||--o{ BidRevision : retains
  QuoteRequest ||--o| Order : becomes
  Order ||--|{ Allocation : contains
  BidRevision ||--o| Allocation : commits
  Workshop ||--o{ Allocation : fulfills
  ProfileVersion ||--o{ Allocation : identifies_accepted_workshop
  Allocation o|--o{ ProductionBatch : links
```

Mỗi User nghệ nhân có một Workshop được tạo cùng lúc đăng ký; Workshop.ownerId unique. Người dùng chỉ tự đăng ký BUYER/ARTISAN; ADMIN tạo bằng lệnh quản trị riêng. Sơ đồ lược ảnh, phiên và giám sát được mô tả bên dưới.

## Các bản ghi và kiểu lưu

| Model               | Dữ liệu / quy tắc                                                                                                                                                                 |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| User                | UUID, email chuẩn hóa unique, tên, role, scrypt hash có salt; không trả hash qua HTTP                                                                                             |
| Session             | Bảng SQL `session`, sid, JSON sess, expire; lưu ID người dùng và CSRF trong phiên PostgreSQL                                                                                      |
| Workshop            | ownerId, currentProfileId?, version, visitStatus, openingHours; con trỏ bản duyệt tách khỏi bản chờ                                                                               |
| ProfileVersion      | workshopId/revision unique, payload JSON đã kiểm tra schema, status và thông tin xét duyệt. PENDING/APPROVED/REJECTED/SUPERSEDED; gửi lại thay bản chờ, không ghi đè bản đã duyệt |
| Category            | UUID, tên unique; dùng chung sản phẩm, RFQ và chuyên môn                                                                                                                          |
| Product             | workshopId/categoryId, tên/mô tả, Decimal(20,0) VND, photoIds[], isListed, version; tắt trưng bày thay vì xóa nguồn gốc                                                           |
| MediaAsset          | Chủ upload, width/height/bytes, publicAt?; file WebP master/thumbnail ngoài bản build, tên UUID do server sinh                                                                    |
| News                | Tác giả BQL, tiêu đề/nội dung, photoIds[], isPublished, version/thời gian; người ngoài chỉ đọc tin công bố                                                                        |
| QuoteRequest        | buyer/category, title/specification, quantity/unit, deliveryDeadline YYYY-MM-DD, photoIds[], status/version; một mặt hàng, không có hạn nhận báo giá riêng                        |
| QuoteInvitation     | Khóa ghép requestId/workshopId, createdAt; danh sách đủ điều kiện tại lúc gửi, lúc chốt vẫn kiểm tra lại                                                                          |
| Bid                 | requestId/workshopId unique, currentRevisionId?, ACTIVE/WITHDRAWN                                                                                                                 |
| BidRevision         | bidId/revision unique, giá Decimal(20,0), offeredQuantity, promisedDate, note/createdAt; mỗi lần sửa tạo bản bất biến                                                             |
| Order               | requestId unique, buyerId, status, totalPriceVnd Decimal(20,0), version; tổng do server tính                                                                                      |
| Allocation          | orderId/workshopId unique, bidRevisionId unique, acceptedProfileId, quantity/status, startedAt/handedOverAt/receivedAt; giữ báo giá và hồ sơ đã chọn                              |
| ProductionBatch     | publicCode UUID unique ổn định, workshop/product/originProfile, allocationId? đơn trị, tên/quantity/version                                                                       |
| ProductionMilestone | batchId, title/description, occurredAt, photoIds[], version/thời gian sửa; không có hàng chờ duyệt                                                                                |
| Hold                | Đúng một requestId/orderId/allocationId, lý do/người/thời gian tạo và gỡ; partial unique chỉ một Hold đang mở/target                                                              |
| CancellationRequest | Đúng một target, requesterId/reason/status, thông tin xét duyệt; partial unique một yêu cầu đang chờ/target                                                                       |
| AuditEvent          | actorId FK, action, targetType/targetId, workshopId/requestId/orderId nếu có, reason/details JSON/createdAt; cùng transaction nghiệp vụ, không có HTTP sửa/xóa                    |

Mảng UUID ảnh giữ thứ tự, không có bảng join ảnh. ProfileVersion.payload chứa categoryIds/tọa độ/ảnh/chứng nhận. Input schema kiểm tra cấu trúc; business kiểm tra phân loại tồn tại, ảnh đúng chủ. Mảng/JSON không có FK từng phần tử: phải ghi qua business, không sửa SQL trực tiếp trong vận hành thường ngày. Mã người xét duyệt/target lịch sử là scalar; cần giữ User và nguồn liên quan, chưa có chức năng xóa tài khoản.

## Ràng buộc giao dịch và truy xuất

BE2-W1-01 đối chiếu [khóa ngoại và chỉ mục](../../apps/server/prisma/migrations/202611090001_init/migration.sql), [CHECK và chỉ mục có điều kiện](../../apps/server/prisma/migrations/202611090002_invariants/migration.sql) với [báo giá](../../apps/server/src/modules/quotations/business/requests.ts), [truy vấn ghi](../../apps/server/src/modules/quotations/data/queries.ts), [tiến độ](../../apps/server/src/modules/quotations/business/progress.ts) và [truy xuất](../../apps/server/src/modules/traceability/business/traceability.ts). Cột cuối dùng tên rút gọn trong [test HTTP và PostgreSQL](../../apps/server/tests/app.test.ts) và [test contract](../../apps/server/tests/contracts.test.ts).

| Quy tắc                                | PostgreSQL                                                                                                                                                                          | Contract và nghiệp vụ                                                                                                                                                        | Kiểm thử                                                                          |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Một mặt hàng, chỉ sửa nháp             | `QuoteRequest` có FK tới người mua và phân loại, `request_quantity_positive`                                                                                                        | `save` kiểm tra chủ, ngày giao và ảnh. `updateDraft` đòi `DRAFT` và đúng `version`                                                                                           | Báo giá riêng, Yêu cầu, chào và chốt 5.000 cốc                                    |
| Chỉ mời đúng xưởng                     | `QuoteInvitation` có hai FK và khóa chính `(requestId, workshopId)`                                                                                                                 | `send` lọc hồ sơ đã duyệt có chuyên môn phù hợp. Không có xưởng thì giữ nháp. `getRequest` kiểm tra lời mời, `requestView` chỉ trả báo giá của chính xưởng                   | 5.000 cốc, Báo giá riêng                                                          |
| Một báo giá mỗi xưởng, giữ các lần sửa | `Bid(requestId, workshopId)` và `BidRevision(bidId, revision)` duy nhất. `currentRevisionId` là FK duy nhất, `bid_values_positive` kiểm tra số chào và giá                          | `bid` so `expectedRevisionId`. `reviseBid` thêm phiên bản rồi chuyển con trỏ. Rút đổi thành `WITHDRAWN`, chào lại vẫn dùng ID phiên bản gần nhất                             | A đổi giá, Rút và chào lại                                                        |
| Chốt đúng cam kết                      | `Order.requestId` là FK duy nhất. `order_total_positive` và `allocation_quantity_positive`. Mỗi `(orderId, workshopId)` và `bidRevisionId` chỉ xuất hiện một lần trong `Allocation` | `accept` kiểm tra người mua, yêu cầu mở, xưởng, `ACTIVE`, phiên bản, ngày, số chào từng xưởng và tổng. Server tính tổng bằng Decimal                                         | 5.000 cốc, PostgreSQL chặn đơn trùng, Tranh chấp sửa/chốt                         |
| Lô đúng xưởng, có thể không gắn đơn    | `ProductionBatch` có FK tới xưởng, sản phẩm, hồ sơ nguồn và một `allocationId` nullable có index thường. `publicCode` duy nhất, `batch_quantity_positive`                           | `create` kiểm tra chủ, cùng xưởng, trạng thái và tổng lô không vượt phần việc. Nhiều lô được trỏ tới cùng phân bổ                                                            | Dừng riêng/toàn đơn, Lô có tối đa một phân bổ                                     |
| Đủ bằng chứng mới bàn giao             | `ProductionMilestone.batchId` là FK tới lô. `photoIds` là mảng                                                                                                                      | `milestone` kiểm tra chủ ảnh và phiên bản khi sửa. `advance` đòi đủ số lượng, mỗi lô có mốc và mỗi mốc có ảnh. `trace` giới hạn lịch sử và mã phân bổ cho chủ xưởng hoặc BQL | Dừng riêng/toàn đơn, Lô có tối đa một phân bổ                                     |
| Tạm dừng hoặc đề nghị hủy đúng phạm vi | Ba FK tùy chọn trên mỗi bảng, hai CHECK và sáu chỉ mục có điều kiện dưới đây                                                                                                        | `lockTrade` kiểm tra quyền trên đích, `supervisionOperations` kiểm tra trạng thái và lý do. `advance` kiểm tra cả lệnh dừng trên đơn lẫn trên phần việc                      | PostgreSQL chặn đơn trùng, Dừng yêu cầu, Dừng riêng/toàn đơn, Tranh chấp sửa/chốt |

**Lần theo giá đã chốt.** Từ `Allocation.bidRevisionId` đọc `BidRevision.id` để lấy giá và số chào tại lúc chốt. Từ `BidRevision.bidId` đọc `Bid` và đối chiếu `workshopId` với phân bổ, `requestId` với `Order.requestId` và cặp khóa lời mời. `Bid.currentRevisionId` phục vụ chào giá đang mở. Nghiệp vụ chỉ thêm phiên bản, không ghi đè bản cũ. Ví dụ A sửa từ 60.000 lên 61.000 VND, khách xác nhận lại thì đơn lưu 3.000 × 61.000 + 2.000 × 60.000 = **303.000.000 VND**.

**Lần theo xưởng nguồn.** `Allocation.acceptedProfileId` giữ hồ sơ đã duyệt khi chốt. `ProductionBatch.originProfileId` giữ hồ sơ đã duyệt khi tạo lô. Hai ID có thể khác nếu xưởng đổi hồ sơ giữa hai thời điểm. Đối chiếu `ProfileVersion.workshopId` với xưởng của lô, sản phẩm và phần việc. Trang QR đọc `originProfile.payload` thay vì tra lại hồ sơ hiện hành. Test bàn giao dùng hai lô 40 và 60 chiếc cho một phần 100 chiếc.

**Giới hạn của DB.** Các FK riêng lẻ xác nhận bản ghi tồn tại. Ứng dụng chịu trách nhiệm ghép đúng xưởng, giữ phiên bản, kiểm tra tổng giữa nhiều dòng và điều kiện chuyển bước. Contract giới hạn số lượng nguyên 1..1.000.000, đơn giá VND dạng chuỗi 1..12 chữ số, ngày giao theo lịch Việt Nam. Ảnh đã công bố được giữ cho lịch sử. Ảnh upload, hồ sơ chờ và yêu cầu báo giá vẫn kiểm tra quyền. Chưa dọn tự động ảnh bỏ dở.

## Trạng thái

```text
QuoteRequest: DRAFT → SENT → BIDDING → ACCEPTED
Order: ACCEPTED → IN_PRODUCTION → DELIVERED
Allocation: ACCEPTED → IN_PRODUCTION → HANDED_OVER → DELIVERED
```

Trước chốt, BQL duyệt hủy request chuyển CANCELLED. Sau chốt, đọc tiến độ từ Order. Xưởng bắt đầu/bàn giao; buyer xác nhận nhận đủ mỗi phần. BQL có thể hủy nguyên phần chưa DELIVERED, kể cả HANDED_OVER; phần đã nhận không đổi.

Order: tất cả nhận → DELIVERED; tất cả hủy → CANCELLED; toàn bộ kết thúc có cả nhận/hủy → CLOSED_INCOMPLETE; còn việc và có phần đã bắt đầu/bàn giao/nhận → IN_PRODUCTION; còn lại ACCEPTED. UI hiện số đã nhận/đã hủy.

## Phạm vi tạm dừng và hủy

[Giám sát](../../apps/server/src/modules/quotations/business/supervision.ts) nhận một `target.kind` và một `target.id`. [targetColumns](../../apps/server/src/modules/quotations/business/access.ts) ghi đúng một FK. PostgreSQL kiểm tra `num_nonnulls("requestId", "orderId", "allocationId") = 1` bằng `hold_one_target` và `cancellation_one_target`. Các chỉ mục `hold_active_*` chỉ cho một lệnh chưa gỡ (`releasedAt IS NULL`) và `cancellation_pending_*` chỉ cho một đề nghị `PENDING` **trên từng đích**. Lịch sử đã đóng được giữ lại.

| Đích                          | BQL tạm dừng                                                                    | Người được đề nghị và hiệu lực khi BQL duyệt hủy                                                                            |
| ----------------------------- | ------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `request` → `requestId`       | Trước chốt, chặn sửa, gửi hoặc bỏ nháp, chào, sửa, rút và chốt báo giá          | Khách sở hữu yêu cầu chưa chốt và chưa hủy. Duyệt chuyển yêu cầu thành `CANCELLED`. Xưởng có thể rút báo giá khi yêu cầu mở |
| `order` → `orderId`           | Chặn bắt đầu, bàn giao và nhận ở tất cả phần việc                               | Khách sở hữu đơn. Duyệt hủy nguyên từng phần còn chưa nhận, giữ nguyên phần đã nhận                                         |
| `allocation` → `allocationId` | Chỉ chặn ba bước trên ở phần này. Xưởng khác vẫn làm được nếu đơn không bị dừng | Khách sở hữu hoặc xưởng thực hiện phần đó. Duyệt hủy trọn phần, kể cả `HANDED_OVER`, trước khi khách nhận                   |

Lệnh dừng không thay trạng thái tiến độ. Gỡ lệnh trên một phần vẫn phải tuân theo lệnh trên đơn. Trong lúc dừng vẫn có thể bổ sung minh chứng, giải trình và đề nghị hủy. Đề nghị `PENDING` tự nó không dừng giao dịch. BQL kiểm tra lại khi duyệt, đóng lệnh dừng của phần đã hủy và của đơn nếu đã kết thúc. Từ chối giữ nguyên giao dịch.

## Đồng thời và chỉ mục

`accept` gọi `touchRequest` để tăng `QuoteRequest.version` trước khi đọc lại. Các lần chốt cùng yêu cầu tranh chấp trên cùng một hàng. [withTransaction](../../apps/server/src/db.ts) chạy ở mức `Serializable`, thử lại toàn bộ khi gặp `P2034` tối đa hai lần sau lần đầu. Sau chốt, các bước tiến độ cập nhật `Order.version`.

Lần chốt đầu ghi đơn, các phân bổ, trạng thái `ACCEPTED` và hai sự kiện `REQUEST_ACCEPTED`, `ORDER_ACCEPTED` trong cùng transaction. Có lỗi thì toàn bộ thay đổi bị hoàn tác. Khi đã có đơn, server so sánh các bộ `(bidId, bidRevisionId, quantity)` sau khi sắp theo `bidId`. Trùng thì trả cùng đơn và không ghi thêm sự kiện. Khác thì trả `409 REQUEST_ALREADY_ACCEPTED`. Khóa duy nhất trên `Order.requestId` cũng chặn ghi trùng trực tiếp.

Chỉ mục theo email, owner, category, trạng thái/ngày tạo, lời mời và allocation theo xưởng, batch/publicCode, milestone batch/ngày, Hold/Cancellation target/trạng thái, Audit target/request/order/thời gian. Không có HTTP xóa vật lý chứng cứ. Không tự cân công suất chung giữa nhiều RFQ; xem [ADR 0004](../adr/0004-per-bid-quantity-and-revisions.md).
