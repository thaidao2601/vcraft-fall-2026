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

## Ràng buộc

- SQL CHECK bảo vệ số lượng/giá dương và đúng một target. FK/unique chống mất nguồn, trùng lời mời, trùng xưởng/phần việc và nhiều Order từ một RFQ.
- Business cùng transaction kiểm tra quyền, hồ sơ/chuyên môn, cùng xưởng, revision, ngày giao, tổng phân bổ đúng RFQ và từng phần không vượt số chào.
- Quantity nguyên 1..1.000.000, giá nguyên VND tối đa 12 chữ số; tiền HTTP là chuỗi. Ngày giao so theo lịch Việt Nam, timestamp là Date/ISO.
- Bàn giao cần tổng lô đúng phần việc, mỗi lô có nhật ký/ảnh. Một lô tối đa một allocation; một allocation có nhiều lô, nhận đủ một lần.
- Lô giữ originProfileId để đổi hồ sơ không viết lại nguồn gốc cũ. QR công khai không trả allocationId, buyer hoặc giá; BQL/chủ xưởng có view riêng.
- Ảnh đã công bố được giữ cho lịch sử. Bỏ ảnh khỏi bản sửa không thu hồi ảnh đã công bố. Ảnh upload/pending/RFQ vẫn kiểm tra quyền; chưa dọn tự động ảnh bỏ dở.

## Trạng thái

```text
QuoteRequest: DRAFT → SENT → BIDDING → ACCEPTED
Order: ACCEPTED → IN_PRODUCTION → DELIVERED
Allocation: ACCEPTED → IN_PRODUCTION → HANDED_OVER → DELIVERED
```

Trước chốt, BQL duyệt hủy request chuyển CANCELLED. Sau chốt, đọc tiến độ từ Order. Xưởng bắt đầu/bàn giao; buyer xác nhận nhận đủ mỗi phần. BQL có thể hủy nguyên phần chưa DELIVERED, kể cả HANDED_OVER; phần đã nhận không đổi.

Order: tất cả nhận → DELIVERED; tất cả hủy → CANCELLED; toàn bộ kết thúc có cả nhận/hủy → CLOSED_INCOMPLETE; còn việc và có phần đã bắt đầu/bàn giao/nhận → IN_PRODUCTION; còn lại ACCEPTED. UI hiện số đã nhận/đã hủy.

Hold độc lập tiến độ. Hold ở Order hoặc chính Allocation chặn chuyển bước phần đó; Hold riêng không chặn xưởng khác. Gỡ con không vượt Hold cha. Vẫn được bổ sung minh chứng/giải trình/gửi yêu cầu hủy; BQL duyệt hủy đóng Hold của phần kết thúc.

## Đồng thời và chỉ mục

Đường ghi giao dịch cập nhật version root trước khi đọc lại: QuoteRequest trước chốt, Order sau chốt. Serializable, retry toàn transaction tối đa ba lần với P2034; thay đổi và Audit cùng commit. Unique Order.requestId bảo vệ bổ sung. Xem [thiết kế](design.md) và [kiểm chứng](../quality/verification.md).

Chỉ mục theo email, owner, category, trạng thái/ngày tạo, lời mời và allocation theo xưởng, batch/publicCode, milestone batch/ngày, Hold/Cancellation target/trạng thái, Audit target/request/order/thời gian. Không có HTTP xóa vật lý chứng cứ. Không tự cân công suất chung giữa nhiều RFQ; xem [ADR 0004](../adr/0004-per-bid-quantity-and-revisions.md).
