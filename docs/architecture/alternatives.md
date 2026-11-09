# Các lựa chọn kiến trúc cho vCraft

Trạng thái: đã chốt **B toàn backend + A trong từng module + H1**, xem [ADR 0005](../adr/0005-modular-monolith-same-origin.md) và chuẩn [modules.md](modules.md). Microservices/Clean/phân lớp toàn backend bên dưới là các phương án đã so sánh, không phải phần đang triển khai. Mã nguồn triển khai theo hướng đã chọn; các hướng còn lại chỉ dùng để tra cứu quyết định.

## Những quyết định khác nhau cần phân biệt

- **Tổ chức mã**: gom theo tầng kỹ thuật hay theo nghiệp vụ; các phần được phép phụ thuộc nhau thế nào.
- **Số ứng dụng backend chạy độc lập**: một ứng dụng hay nhiều ứng dụng gọi nhau qua mạng.
- **Triển khai giao diện**: Express phục vụ React build hay frontend được phát hành ở nơi riêng.
- **Repository**: một repo vẫn có thể chứa frontend/backend riêng và nhiều module. Số thư mục không quyết định số máy chủ hay số ứng dụng backend.

[design.md](design.md) dùng bảy module, mỗi module Controller → Business → Data, cùng chạy trong một Express; React build cùng origin khi public. Q19 chốt TV1 FE, TV2 BE nền tảng, TV3 BE giao dịch; Q20 chốt bốn tuần phát triển và tuần 5 tùy chọn kiểm tra.

## A — Một backend phân lớp chung

Chia toàn backend theo trách nhiệm kỹ thuật: nhận request → xử lý nghiệp vụ → truy cập dữ liệu. Trong đồ án thường gặp cách gọi MVC, nhưng controller/business/data là cách phân lớp; MVC không hoàn toàn đồng nghĩa với ba tầng này. React vẫn giữ phần giao diện.

```text
server/src/
  controllers/
    quote-requests.ts
    orders.ts
  business/
    quotations.ts
    order-workflow.ts
  data/
    trading-store.ts
  security/
```

Ví dụ chốt 5.000 cốc: controller đọc phiên/input rồi gọi `acceptAllocations(actor, input)` ở tầng business. Implementation tự kiểm tra báo giá/Hold/quyền/số lượng và ghi Order + Allocation + Audit trong một transaction. Controller không gọi ba lần ghi riêng để ghép thành một đơn.

**Lợi:** quen thuộc, dễ bắt đầu nếu nhóm đã học MVC/phân lớp; nhiệm vụ từng tầng rõ; dùng tốt Prisma và PostgreSQL. Vẫn có interface sâu, kiểm thử tốt và giao dịch an toàn khi quy tắc đặt đúng ở business.

**Hại:** sửa một nghiệp vụ thường đi qua các thư mục controller, business, data; các tầng chung có thể trở thành nơi mọi người cùng sửa. Khi việc báo giá/đơn/giám sát lớn lên, quyền sở hữu từng nghiệp vụ dễ mờ và dễ có đường ghi bỏ qua quy tắc chung nếu thiếu review.

**Seam và kiểm thử:** interface giữa HTTP và business. Pure calculations kiểm tra trực tiếp; chốt/khóa/rollback kiểm tra qua interface bằng PostgreSQL thật. Không cần generic repository chỉ để mỗi truy vấn đi qua thêm một lớp.

**Chọn khi:** nhóm quen phân lớp, ưu tiên cách tổ chức dễ nhận diện và sẵn sàng giữ chặt quy tắc giao dịch. Không nên phân mỗi người một tầng rồi chờ nhau; vẫn chia theo luồng chức năng hoàn chỉnh.

## B — Modular monolith: một backend, chia module nghiệp vụ

Gom những quy tắc thay đổi cùng nhau vào một module. Tất cả module vẫn chạy trong cùng ứng dụng Express và có thể dùng chung transaction PostgreSQL.

```text
server/src/modules/
  identity/
  workshops/
  catalog/
  traceability/
  quotations/
    public.ts
    controller/routes.ts
    business/bids.ts
    business/accept-allocations.ts
    business/progress.ts
    data/queries.ts
    tests/accept-allocations.test.ts
  community/
  media/
```

Ví dụ chốt 5.000 cốc: HTTP gọi `quotations.acceptAllocations(actor, input)`. Module `quotations` giữ việc gửi/chào giá, bản báo giá đã chọn, phân bổ, chuyển bước, Hold, hủy và lịch sử giao dịch. Màn hình khách, xưởng và BQL đều đi qua interface này cho các thao tác liên quan.

**Lợi:** khi thay quy tắc báo giá hoặc tạm dừng, phần lớn thay đổi tập trung tại `quotations` — locality tốt. Một lời gọi che được nhiều kiểm tra và ghi dữ liệu — depth tốt. Dễ chia người sở hữu nghiệp vụ, vẫn triển khai và debug một backend. Với vCraft, phân lớp Controller → Business → Data bên trong từng module đã được người dùng chốt.

**Hại:** cần thống nhất module nào sở hữu dữ liệu và tránh import file implementation của nhau. TypeScript không tự biến thư mục thành một rào chắn. `quotations` có thể lớn; phải tách file nội bộ có ý nghĩa, tránh gom hết vào một file hoặc để `admin` sửa trực tiếp bảng của module khác.

**Seam và kiểm thử:** `public.ts` công bố interface; caller không biết thứ tự khóa, ghi audit hay truy vấn Prisma. Truyền PrismaClient cụ thể lúc khởi tạo. Dùng PostgreSQL riêng để thử đồng thời; chưa cần dựng một bộ adapter giả cho cả cơ sở dữ liệu.

**Chọn khi:** muốn nhóm 3 người phát triển song song theo nghiệp vụ, có quy tắc giao dịch tương đối sâu nhưng vẫn muốn giữ công sức vận hành vừa phải. Đây là phương án đã chọn cho vCraft, kết hợp phân lớp A ở bên trong.

## C — Modular monolith với Clean/Hexagonal

Vẫn một backend và vẫn có module nghiệp vụ, nhưng tách thêm quy tắc và các thao tác khỏi Express/Prisma. Core định nghĩa interface mình cần; adapter cụ thể thực hiện việc đọc/ghi hoặc giao tiếp. Các hướng này có thể kết hợp với B, không phải đối lập với việc chia module.

```text
modules/quotations/
  public.ts
  domain/               # quy tắc và kiểu nghiệp vụ
  application/          # điều phối các thao tác
  ports/                # các internal seams thực sự cần thay thế
  adapters/
    prisma/
    http/
```

HTTP vẫn gọi `acceptAllocations(actor, input)`. Khác B chủ yếu ở implementation: phần tính/phê chuẩn phân bổ không biết Prisma; phần lưu dữ liệu, khóa và transaction nằm trong adapter. Interface phải giữ nguyên cam kết Order + Allocation + Audit cùng commit.

**Lợi:** cô lập thay đổi framework/lưu trữ rõ hơn; dễ chạy nhiều kiểm thử quy tắc thuần; phù hợp khi thực sự có nhiều adapter hoặc nhiều cách gọi cùng nghiệp vụ. Có ích nếu mục tiêu học kiến trúc này là một ưu tiên của nhóm.

**Hại:** thêm port, mapping, kiểu trung gian và cách ghép dependency. Chia transaction không đúng có thể làm mất tính nguyên tử dù sơ đồ nhìn có vẻ sạch. Nếu chỉ có một adapter Prisma và không có nhu cầu thay thế thực, nhiều seam mới chỉ mang lợi ích giả định. Chi phí viết và giải thích các lớp tăng ngay trong đồ án.

**Seam và kiểm thử:** external interface có thể giống B và có depth tương đương; khác biệt là các internal seams. Adapter in-memory chỉ giúp thử policy, không chứng minh isolation hoặc tranh chấp PostgreSQL. Vẫn cần kiểm thử tích hợp database thật.

**Chọn khi:** nhóm muốn chủ động đầu tư vào core độc lập hạ tầng, có đủ thời gian học/giữ quy ước, hoặc đã có dependency thực sự cần nhiều adapter. Không cần áp dụng cùng mức độ cho mọi module CRUD nhỏ.

Nguồn mô tả nguyên tắc: [Clean Architecture — tác giả Robert C. Martin](https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html), [Hexagonal/Ports and Adapters — tác giả Alistair Cockburn](https://alistair.cockburn.us/hexagonal-architecture).

## D — Microservices: nhiều backend triển khai độc lập

Đây là thay đổi về phân phối và vận hành, không chỉ đổi tên thư mục. Ví dụ identity, catalog và trading chạy ở các process/backend riêng, giao tiếp qua mạng, có quyền sở hữu dữ liệu và chu kỳ phát hành riêng.

**Lợi:** các nhóm có thể phát hành độc lập; các phần có nhu cầu tải khác nhau có thể được cấp tài nguyên riêng; cô lập một số lỗi vận hành nếu thiết kế tốt.

**Hại:** thêm xác thực giữa các backend, lỗi mạng, retry, theo dõi log liên hệ, nhiều cấu hình chạy local và nhiều đơn vị triển khai. Nếu chia cả báo giá, Order/Allocation và audit sang các database độc lập, một transaction PostgreSQL hiện tại không còn bao trùm toàn bộ việc chốt; phải thiết kế phối hợp, trạng thái trung gian và xử lý lỗi từng phần.

Ví dụ A đã được ghi nhận nhưng ghi phần B lỗi thì hệ thống phải quyết định hoàn tác, tiếp tục hay chờ xử lý, thay vì dựa vào rollback của cùng một transaction. [AWS: Saga orchestration](https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/saga-orchestration.html) mô tả cách phối hợp và các đánh đổi nhất quán/isolation cho nghiệp vụ phân tán.

**Chọn khi:** có nhu cầu độc lập về tải/phát hành đã được xác định, nhiều nhóm sở hữu rõ và khả năng vận hành hệ phân tán. Với vCraft hiện tại, chưa có nhu cầu đủ mạnh để chọn D; không cần D chỉ vì website lên public hoặc có ba vai trò.

Nếu sau này tách xử lý ảnh hay gửi thông báo, vẫn có thể giữ giao dịch chốt/phân bổ/audit trong một nơi sở hữu ghi; không bắt buộc tách những bước cần cùng commit.

## So sánh để chọn cách tổ chức backend

| Điều bạn ưu tiên                                                            | Phương án phù hợp                               |
| --------------------------------------------------------------------------- | ----------------------------------------------- |
| Nhóm đã quen MVC/phân lớp, muốn dùng kiến thức đó                           | A, với nghiệp vụ tập trung và transaction chung |
| Chia việc theo nghiệp vụ, giảm phần cơ chế phải tự dựng, đủ phát triển tiếp | B                                               |
| Học/duy trì core độc lập Express/Prisma là mục tiêu quan trọng              | C, áp dụng có chọn lọc                          |
| Nhiều nhóm cần triển khai/tải độc lập và chấp nhận vận hành phân tán        | D                                               |

A/B/C không tự quyết định bảo mật, tốc độ hoặc tính đúng đắn. A vẫn có thể chốt đơn an toàn; B vẫn cần quy ước; C vẫn cần kiểm tra database thật. B cũng có thể dùng phân lớp nội bộ và áp dụng một seam theo hướng C khi có nhu cầu thật.

## H1/H2 — Lựa chọn triển khai frontend độc lập với A/B/C

| Phương án                                               | Lợi                                                                                            | Hại/công việc thêm                                                                                                                                                          |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **H1: Express phục vụ React build, cùng origin**        | Phiên/CSRF, URL ảnh và QR dễ cấu hình; một bản phát hành ứng dụng; phù hợp một máy chủ ban đầu | Giao diện/backend phát hành cùng nhau; nếu cần cache/phát hành độc lập hơn thì bổ sung hạ tầng sau                                                                          |
| **H2: Frontend ở static host/CDN, Express ở nơi riêng** | Phát hành frontend độc lập, cache file tĩnh riêng, chọn hạ tầng từng phần                      | Hai quy trình phát hành/cấu hình. Nếu dùng origin khác nhau, cần cấu hình CORS, credentials, cookie và media đúng; khác site còn có thể chịu hạn chế cookie của trình duyệt |

H2 vẫn có thể dùng proxy để giữ cùng origin công khai; cùng origin không đồng nghĩa bắt buộc cùng một máy. React gọi Express riêng cũng không khiến backend trở thành microservices.

## Kết luận đã chọn

Giữ một repository, **B + A trong từng module + H1**: một backend chia module nghiệp vụ, một PostgreSQL, giao diện/backend cùng origin khi public. Controller nhận HTTP, Business giữ quy tắc/điều phối, Data dùng Prisma/transaction; không để controller ghép nhiều lần commit thành việc chốt đơn. Cấu trúc thống nhất tại [modules](modules.md), không áp dụng biến thể khác cho mỗi thành viên.

Lựa chọn này tập trung công sức của nhóm vào ba vai trò, QR/nhật ký, báo giá nhiều xưởng, bản đồ, ảnh và giám sát. Nó vẫn cần giữ quy ước module và kiểm thử transaction; cách tổ chức mã không tự ngăn lỗi nghiệp vụ.

Lựa chọn đã ghi tại ADR 0005. Frontend/backend phát triển song song theo [kế hoạch tích hợp](../planning/roadmap.md); cùng origin khi public không buộc hai phía làm tuần tự.
