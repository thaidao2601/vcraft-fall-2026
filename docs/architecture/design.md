# Thiết kế vCraft

Trạng thái: đã chốt modular monolith, phân lớp trong từng module và H1; các quyết định Q1–Q28 được ghi trong [question-choices.md](../decisions/question-choices.md). Q29 có thể chọn sau local, trước public; không chặn phát triển local. Mã nguồn và đường chạy local đã được dựng theo thiết kế này.

Đọc [modules.md](modules.md) để biết từng module/tầng; [data-model.md](data-model.md) cho dữ liệu; [work-breakdown.md](../planning/work-breakdown.md) cho chủ trì, phụ thuộc và kết quả bàn giao.

## Kiến trúc đã chốt

Một repository, một backend Express chia bảy module nghiệp vụ, một PostgreSQL. Mỗi module tách Controller → Business → Data. React/Vite phát triển độc lập qua contract chung; production Express phục vụ bản build React cùng origin — H1.

```mermaid
flowchart LR
  FE[React] --> HTTP[Controller của module]
  HTTP --> BIZ[Business của module]
  BIZ --> DATA[Data của module]
  DATA --> DB[(PostgreSQL)]
  DATA --> FILES[Ảnh đã tối ưu]
```

Các module là identity, workshops, catalog, community, quotations, traceability và media. Khu vực BQL là các màn hình gọi interface nghiệp vụ tương ứng; không tạo một module khác được quyền cập nhật tùy ý toàn bộ bảng.

## Cấu trúc hiện tại

```text
apps/
  web/src/
    features/                 # các màn hình theo module, khu vực vai trò
    ui/                       # form và phần hiển thị dùng chung thực sự
    http.ts
    main.tsx                  # router và điểm khởi động React
    styles.css
  server/
    src/
      modules/
        identity/
        workshops/
        catalog/
        community/
        quotations/
          public.ts
          controller/routes.ts
          business/<nghiep-vu>.ts
          data/queries.ts
        traceability/
        media/
      security/
      audit.ts
      db.ts
      app.ts
      main.ts
    tests/app.test.ts         # HTTP xuyên module + PostgreSQL riêng
    prisma/
      schema.prisma
      migrations/
packages/contracts/src/       # schema/kiểu theo module; index.ts là interface công khai
scripts/                      # dev/build/seed/admin/test database
ops/                          # compose production, proxy HTTPS, quyền DB
docs/
```

Cấu trúc các tầng minh họa ở quotations áp dụng cho cả bảy module. Khi cần, tách thêm file theo thao tác trong đúng tầng; không dựng lớp repository tổng quát cho mỗi bảng.

npm workspaces dùng một package-lock.json. Dockerfile ở gốc; compose.yaml cho PostgreSQL local, ops/compose.production.yaml cho đường VPS tham khảo. Q29 chưa chọn nhà cung cấp/tên miền; cấu hình không đồng nghĩa đã deploy. Xem [phát triển](../guides/development.md) và [triển khai](../guides/deployment.md).

## Quy tắc interface và phối hợp

- Controller kiểm tra cấu trúc request, lấy actor từ phiên, gọi business và trả JSON. Không gọi Prisma, không tự tính giá/đổi trạng thái.
- Business giữ quyền, invariants và orchestration; data thực thi truy vấn/transaction. Một thao tác nghiệp vụ có thể ghi nhiều bảng nhưng chỉ commit một lần.
- Module khác dùng public.ts. Trong tầng data, projection liên kết cần cho transaction phải được thống nhất với chủ dữ liệu; quyền ghi theo module sở hữu. Không gọi HTTP nội bộ chỉ để chia module.
- packages/contracts dùng chung input/output/mã lỗi; không đưa PrismaClient hoặc model chứa bí mật sang trình duyệt.
- Kiểm tra tự động chiều phụ thuộc bằng architecture:check. `.editorconfig`/`.gitattributes` giữ UTF-8/LF; TypeScript chặn import/biến thừa và sai chữ hoa/thường trên Windows/Linux.
- TV1 chủ trì FE; TV2 chủ trì identity/workshops/catalog/community/media; TV3 chủ trì quotations/traceability. Phân công và lịch đã chốt tại roadmap; không đổi người theo phỏng đoán kỹ năng.

## Tài khoản, hồ sơ và nội dung

- Buyer tự đăng ký. Xưởng cũng tự đăng ký tài khoản đại diện và gửi hồ sơ để BQL xét duyệt — Q22 cập nhật đề xuất cũ BQL tạo tài khoản.
- Tài khoản xưởng chờ duyệt chỉ hoàn thiện/xem hồ sơ và ảnh cần thiết; chưa công khai sản phẩm hoặc chào giá. BQL duyệt hồ sơ ban đầu để cấp quyền hoạt động, không cần hai hàng chờ độc lập cho cùng việc xác minh.
- Mỗi đại diện một xưởng; không cho đăng ký công khai ADMIN. Mỗi người được cấp dữ liệu theo vai trò và quyền sở hữu từ server.
- Hồ sơ cần duyệt gồm tên/người đại diện, câu chuyện, ảnh xưởng, địa chỉ/tọa độ, liên hệ, chuyên môn và chứng nhận. Bản thay đổi chờ duyệt không ghi đè bản đang công khai; từ chối giữ bản cũ.
- Giờ mở cửa và trạng thái đón khách là thông tin vận hành, chủ xưởng tự cập nhật — Q21.
- Sản phẩm và nhật ký tự đăng/sửa, không cần duyệt trước. BQL chủ động kiểm tra định kỳ, ghi nhận lần kiểm tra/yêu cầu giải trình. Thay đổi giữ lịch sử; không xóa vật lý chứng cứ cần cho kiểm tra.

## RFQ, báo giá và chốt

- Mỗi yêu cầu một mặt hàng cùng quy cách, số lượng và đơn vị. Có phân loại, mô tả/ảnh tham khảo và hạn giao; không thêm hạn nhận báo giá riêng — Q24.
- Chỉ sửa nội dung khi DRAFT. Gửi tới các xưởng đã duyệt có chuyên môn đúng phân loại; danh sách lời mời lưu vết lần gửi. Khi chốt kiểm tra lại xưởng vẫn đủ điều kiện — Q23.
- Xưởng chỉ xem báo giá của mình; buyer sở hữu yêu cầu và BQL xem tất cả báo giá của yêu cầu.
- Một báo giá hiện hành/xưởng/yêu cầu: đơn giá VND, số lượng tối đa và ngày giao. Được sửa/rút khi chưa chốt, request còn mở và ngày giao còn hợp lệ — Q25.
- Giá theo một mức, chưa thêm MOQ, giá bậc hay nhiều tiền tệ. Sửa tạo BidRevision mới, không viết đè bản đã được chấp nhận.
- Buyer chọn một hoặc nhiều xưởng. Từng phần nguyên dương, không vượt số lượng chào; tổng bằng đúng yêu cầu. Giá/tổng tiền do server tính chính xác bằng số nguyên/Decimal VND.
- Chỉ có hạn giao; ngày cam kết còn hợp lệ và không muộn hơn hạn khách. Quá hạn không tự hủy lịch sử/yêu cầu; UI thể hiện quá hạn và không cho chốt ngày giao đã hết. Muốn đổi nội dung/hạn phải theo quy trình hủy và tạo yêu cầu mới.

Ví dụ interface chốt, còn implementation nằm trong các tầng của quotations:

```typescript
acceptAllocations(actor, {
  requestId,
  selections: [
    { bidId, bidRevisionId, quantity: 3000 },
    { bidId: anotherBidId, bidRevisionId: anotherRevisionId, quantity: 2000 },
  ],
});
```

Actor do server xác minh; caller không gửi giá/tổng đã tính hoặc tự gán trạng thái/quyền. Business kiểm tra buyer, request, Hold, điều kiện xưởng, revision và số lượng; data lưu Order + Allocation + Audit cùng transaction.

Báo giá đổi khi khách giữ bản cũ trả lỗi BID_CHANGED để xem lại. Không tự giảm lựa chọn hoặc đổi giá thay khách. Nhấn chốt lặp chỉ tạo một Order; chọn lại khác sau khi request đã chốt báo xung đột.

## Tiến độ, lô, bàn giao và hủy

- Lô thuộc một xưởng/một sản phẩm; có thể không gắn đơn hoặc gắn tối đa một Allocation. Một Allocation có nhiều lô; chưa chia một lô cho nhiều đơn — Q26.
- Mỗi phần bàn giao/nhận đủ một lần. Trước bàn giao cần các lô cùng nguồn liên kết có tổng đúng số lượng và nhật ký/ảnh — Q27.
- Xưởng xác nhận bắt đầu và báo bàn giao; buyer xác nhận nhận. Đơn vào In Production khi có phần bắt đầu, chỉ Delivered khi mọi phần đều nhận đủ.
- BQL được Hold một phần hoặc cả Order; phần không liên quan vẫn tiếp tục nếu Order cha không Hold. Các bên vẫn đọc, giải trình, yêu cầu hủy và ghi nhật ký minh chứng; không chuyển bước ở phạm vi bị dừng. Chỉ BQL gỡ với lý do, không tự gia hạn.
- Bên muốn hủy gửi CancellationRequest, chưa tự hủy giao dịch. BQL có thể hủy nguyên phần buyer chưa xác nhận nhận, kể cả đã bắt đầu/báo bàn giao sau khi xem giải trình. Không hủy số lượng lẻ trong một phần, không viết lại phần đã nhận — Q28.
- Khi kết thúc có phần hủy, hiển thị rõ số đã nhận/đã hủy và kết quả chưa hoàn thành đủ, không gán Delivered. Thuê tiếp bằng RFQ mới.

## Transaction và lịch sử

Business điều phối qua data; tất cả đường ghi liên quan phải tuân theo cùng cơ chế. Cơ chế hiện tại, được kiểm thử tại apps/server/tests/app.test.ts:

1. Transaction Serializable, cập nhật version bản ghi gốc trước đọc/ghi các bản con: QuoteRequest trước chốt, Order sau chốt.
2. Đọc lại quyền, Hold, trạng thái, bản báo giá, điều kiện xưởng trong transaction.
3. Ghi thay đổi và Audit Event cùng commit. Không gọi mạng/xử lý ảnh trong transaction.
4. Retry cả transaction tối đa ba lần cho P2034; hết lượt trả xung đột có thể thử lại. Không retry một revision cũ thành chấp nhận revision mới.
5. Chuyển bước/Hold/hủy và liên kết lô tuân theo cùng thứ tự khóa; khi chạm nhiều bản ghi con dùng thứ tự ID cố định.

Các tranh chấp được kiểm thử qua HTTP trên PostgreSQL riêng; vẫn cần đo tải khi public. Isolation không thay thế kiểm tra nghiệp vụ. [Prisma v7 transactions](https://www.prisma.io/docs/orm/v7/prisma-client/queries/transactions).

Lịch sử có actor/thời gian hệ thống/hành động/lý do và nội dung thay đổi phù hợp; không có HTTP sửa/xóa Audit. Không log mật khẩu, cookie hoặc session ID. BQL có dữ liệu giám sát theo Q9; các bên chỉ xem phần được phép, QR không chứa dữ liệu riêng của buyer/giá đơn.

## HTTP và giao diện

- JSON camelCase, timestamps ISO 8601; ngày giao theo lịch Việt Nam; tiền VND dưới dạng chuỗi nguyên.
- Lỗi có code/message/fields nếu cần. Phân biệt chưa đăng nhập, không có quyền, sai input, xung đột phiên bản/trạng thái/Hold và file quá lớn.
- Hành động gửi/chốt/start/handover/receive/hold/resolve-cancellation có endpoint riêng, không nhận một trường status tùy ý để bỏ qua bước.
- Danh sách phân trang; frontend cập nhật bằng fetch, URL sâu/QR tải trực tiếp được.

Các trang công khai: trang đầu, danh mục/xưởng/sản phẩm, bản đồ, tin, QR. Buyer: RFQ, so sánh/phân bổ, đơn, nhận hàng/hủy/giải trình. Artisan: hồ sơ, sản phẩm, lô/nhật ký/QR, chào giá/phần việc. BQL: duyệt hồ sơ, giám sát/Hold/hủy, kiểm tra nội dung và tin.

UI ưu tiên hình ảnh gốm Bát Tràng, mobile/desktop, bàn phím/label, loading/empty/error; có danh sách xưởng khi nền bản đồ không tải. TV1 giữ chuẩn UI, TV2/TV3 hỗ trợ form theo work-breakdown.

## Bảo vệ và tài nguyên

Phiên PostgreSQL, cookie HttpOnly/SameSite phù hợp/Secure khi HTTPS, đổi ID sau login và hủy sau logout; hash mật khẩu có salt, CSRF và giới hạn đăng nhập. Kiểm tra quyền trong business, không chỉ ẩn nút.

Backend kiểm tra JPEG/PNG/WebP thực, tối đa 8 ảnh/lượt, 5 MiB/ảnh, 40 triệu pixel/ảnh. Sharp tạo WebP master tối đa 1600px và thumbnail tối đa 420px, tự xoay theo metadata. Tên file UUID do server sinh, lỗi một lượt thì dọn file của lượt đó; ảnh pending/private không công khai chỉ vì biết URL. [Express session](https://expressjs.com/en/resources/middleware/session/).

Chưa có thanh toán/hoàn tiền, vận chuyển, chat, lịch trải nghiệm hoặc tự chứng minh hàng hóa/thanh toán ngoài nền tảng. Bản đầu cũng không tự cân công suất dùng chung: hai báo giá khác nhau có thể được chốt trước khi xưởng kịp điều chỉnh.
