# Danh mục module và phân lớp

Trạng thái: đã chốt hướng modular monolith, mỗi module phân lớp Controller → Business → Data. Phân công theo Q19, nghiệp vụ theo [question-choices.md](../decisions/question-choices.md), đầu việc theo [work-breakdown.md](../planning/work-breakdown.md). Cấu trúc này đã được triển khai trong apps/server/src/modules; kiểm thử tích hợp chung ở apps/server/tests.

## Cấu trúc thống nhất

```text
apps/server/src/modules/<module>/
  public.ts
  controller/
    routes.ts
  business/
    <nghiep-vu>.ts
  data/
    queries.ts

apps/web/src/features/<module>/
  <cac-man-hinh-va-form>.tsx

packages/contracts/src/index.ts
packages/contracts/src/<module>.ts
packages/contracts/src/common.ts
packages/contracts/src/labels.ts
apps/server/tests/app.test.ts
apps/server/tests/contracts.test.ts
```

Tên các file nghiệp vụ theo chức năng cụ thể; không bắt buộc một class/file cho mỗi bảng. Khi implementation lớn thì tách file trong đúng tầng, không đưa quy tắc trở lại controller.

Contract đã chia theo module để TV2/TV3 sửa độc lập; FE/BE vẫn import qua `@vcraft/contracts`. common.ts chứa input/kiểu chung, labels.ts chứa nhãn hiển thị không kéo phần validation vào trình duyệt. `npm run architecture:check` kiểm tra thư mục, import qua public.ts, chiều phụ thuộc và việc tách DB khỏi controller/business.

| Phần                 | Trách nhiệm                                                                            | Quy tắc                                                                                         |
| -------------------- | -------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `public.ts`          | Interface được các phần khác của ứng dụng sử dụng                                      | Công bố các thao tác và dữ liệu cần thiết; không xuất toàn bộ file nội bộ                       |
| `controller/`        | Nhận HTTP, đọc danh tính từ phiên, kiểm tra cấu trúc input, gọi business, trả JSON/lỗi | Không query Prisma, không tự tính giá hoặc đổi trạng thái                                       |
| `business/`          | Quyền nghiệp vụ, kiểm tra điều kiện, tính toán và điều phối transaction qua tầng data  | Không phụ thuộc cách trình bày HTTP; một lần chốt phải bao trùm toàn bộ thay đổi liên quan      |
| `data/`              | Truy vấn Prisma, lưu dữ liệu, thao tác khóa/version và thực thi transaction            | Không tự quyết định quyền hoặc bước chuyển nghiệp vụ thay business                              |
| `apps/server/tests/` | Kiểm tra HTTP xuyên module                                                             | Transaction/quyền dữ liệu dùng PostgreSQL kiểm thử riêng                                        |
| `packages/contracts` | Schema Zod đầu vào, kiểu view JSON, nhãn hiển thị, helper URL ảnh                      | FE và BE dùng chung; không xuất PrismaClient sang trình duyệt. Ví dụ/mã lỗi ở reference/http.md |

Quy tắc transaction: business điều phối, data thực hiện việc truy cập/ghi trong cùng transaction context. Controller không lần lượt gọi tạo Order, tạo Allocation và ghi Audit bằng các transaction riêng. Data có thể đọc projection liên kết cần cho giao dịch; chỉ module sở hữu được ghi nghiệp vụ của mình. Những thay đổi liên module phải được chủ phần liên quan xem lại trong lúc tích hợp.

## Bảng chủ trì

| Module         | BE chủ trì | FE chủ trì                           | Hỗ trợ form                                         |
| -------------- | ---------- | ------------------------------------ | --------------------------------------------------- |
| `identity`     | TV2        | TV1                                  | TV2 hỗ trợ lỗi/phiên/quyền                          |
| `workshops`    | TV2        | TV1 cho trang công khai              | TV2 làm form hồ sơ và màn duyệt theo khung UI chung |
| `catalog`      | TV2        | TV1 cho danh mục/chi tiết            | TV2 làm form quản lý sản phẩm                       |
| `community`    | TV2        | TV1 cho tin công khai                | TV2 làm form quản lý tin                            |
| `media`        | TV2        | TV1 làm điều khiển upload dùng chung | TV2 hỗ trợ tích hợp upload vào form                 |
| `quotations`   | TV3        | TV1 cho luồng buyer và trang tiến độ | TV3 làm form chào giá, giao nhận và thao tác BQL    |
| `traceability` | TV3        | TV1 cho trang QR công khai           | TV3 làm form lô/nhật ký                             |

TV1 giữ bố cục, thành phần form, trạng thái tải/lỗi và responsive chung; TV2/TV3 dùng lại để tránh ba kiểu giao diện. Trách nhiệm trên là phân công đã được người dùng đồng ý, không phải ước tính số giờ cân bằng giữa các thành viên.

## identity — Tài khoản và phiên

- **Controller:** đăng ký buyer, đăng ký đại diện xưởng, đăng nhập/đăng xuất, đọc phiên và CSRF.
- **Business:** chỉ cho đăng ký công khai các vai trò phù hợp; tài khoản xưởng chờ BQL duyệt, được hoàn thiện hồ sơ trước khi hoạt động. Chưa duyệt không đăng sản phẩm/chào giá. Không cho tự đăng ký ADMIN.
- **Data:** User, Session, dữ liệu trạng thái xác minh liên quan; hash mật khẩu và dữ liệu phiên không xuất sang FE.
- **Bàn giao:** danh tính server tin cậy cho module khác, contract phiên/lỗi quyền; FE không tự gán role hoặc workshopId.
- **Nghiệm thu:** đăng ký/đăng nhập/đăng xuất, chặn đặc quyền, mất quyền sau logout, tài khoản xưởng chưa duyệt bị giới hạn đúng.

## workshops — Hồ sơ và địa điểm xưởng

- **Controller:** đọc xưởng công khai; gửi bản hồ sơ ban đầu/thay đổi; BQL duyệt/từ chối; cập nhật thông tin đón khách.
- **Business:** mỗi tài khoản đại diện một xưởng; hồ sơ xác minh phải duyệt. Hồ sơ gồm tên/người đại diện, câu chuyện, ảnh xưởng, địa chỉ/tọa độ, liên hệ, chuyên môn, chứng nhận. Giờ/trạng thái đón khách là thông tin vận hành tự cập nhật theo Q21.
- **Data:** Workshop, các phiên bản hồ sơ, quan hệ chuyên môn/phân loại, ảnh/chứng nhận; giữ bản đã duyệt hiện hành khi có bản mới chờ duyệt.
- **Bàn giao:** projection hồ sơ công khai, tọa độ/map, tình trạng hợp lệ và chuyên môn để kiểm tra gửi/chốt báo giá.
- **Nghiệm thu:** không lộ hồ sơ/ảnh chờ duyệt; từ chối thay đổi không làm mất bản cũ; chỉ xưởng được duyệt xuất hiện công khai.

## catalog — Sản phẩm và phân loại

- **Controller:** danh mục/lọc theo xưởng và phân loại; chi tiết; form đăng/sửa/ngừng trưng bày; BQL ghi nhận kiểm tra sản phẩm/yêu cầu giải trình.
- **Business:** đúng chủ xưởng, xưởng đã duyệt, giá niêm yết hợp lệ, ảnh đúng quyền; sản phẩm tự đăng/sửa không cần BQL duyệt trước.
- **Data:** Product, Category, liên kết ảnh và lịch sử; sản phẩm đã có lô không bị xóa mất nguồn gốc. Kết quả kiểm tra có BQL thực hiện, ngày, kết quả và ghi chú trong Audit Event; quyền đọc theo BQL/đúng chủ xưởng, không tự công khai ghi chú riêng.
- **Bàn giao:** danh mục/chi tiết có phân trang và thumbnail; tham chiếu sản phẩm hợp lệ để tạo lô; form ghi nhận và lịch sử kiểm tra cho BQL/chủ xưởng theo quyền.
- **Nghiệm thu:** lọc bằng fetch, không sửa sản phẩm xưởng khác, sửa có lưu vết để BQL kiểm tra định kỳ.

## community — Tin cộng đồng

- **Controller:** đọc tin đã công bố; BQL tạo/sửa/ngừng công bố.
- **Business:** chỉ BQL quản lý; phân biệt bản chưa công bố với tin công khai; kiểm tra nội dung/ảnh.
- **Data:** News, ảnh liên quan, tác giả và lịch sử thay đổi.
- **Bàn giao:** danh sách/chi tiết tin, form quản lý trong khu vực BQL.
- **Nghiệm thu:** người ngoài không thấy bản chưa công bố và không có quyền sửa tin.

## media — Ảnh và quyền truy cập

- **Controller:** upload nhiều ảnh, đọc đúng biến thể được cấp quyền; lỗi có cấu trúc cho form.
- **Business:** kiểm tra nội dung file, số lượng/kích thước/pixel theo cấu hình; chủ sở hữu và quyền công khai; ảnh chờ duyệt hoặc ảnh giao dịch không tự công khai sau upload.
- **Data:** metadata MediaAsset, liên kết, đường dẫn file server sinh và lưu các biến thể tối ưu.
- **Bàn giao:** upload dùng chung cho hồ sơ, sản phẩm, tin, ảnh tham khảo và nhật ký; master/thumbnail thật được xử lý ở backend.
- **Nghiệm thu:** chặn file giả, file quá lớn, truy cập ảnh riêng; một lượt upload lỗi không để kết quả dở dang. Giới hạn: 8 ảnh/lượt, 5 MiB/ảnh, 40 MP/ảnh, master 1600px và thumbnail 420px.

## quotations — Yêu cầu, báo giá và thực hiện đơn

- **Controller:** tạo/sửa nháp/gửi yêu cầu; chào/sửa/rút báo giá; chốt phân bổ; bắt đầu/bàn giao/nhận; yêu cầu hủy, BQL giải quyết, đánh dấu bất thường, Hold và giải trình.
- **Business:** một mặt hàng/yêu cầu; gửi xưởng đã duyệt đúng chuyên môn; từng phần nguyên dương, không vượt số lượng chào, tổng đúng yêu cầu. Xưởng chỉ xem báo giá của mình; buyer sở hữu và BQL xem toàn bộ. Kiểm tra lại điều kiện xưởng khi chốt.
- **Business về giá/thời gian:** một đơn giá VND, số lượng tối đa và ngày giao; một báo giá hiện hành/xưởng/yêu cầu; sửa/rút trước chốt có lịch sử. Chỉ có hạn giao, không thêm hạn nhận báo giá riêng. Chốt theo đúng phiên bản khách đã xem, dữ liệu đổi thì phải xem lại.
- **Business về tiến độ:** xưởng bắt đầu/bàn giao, buyer xác nhận nhận đủ một lần/phần. Bàn giao cần các lô có nhật ký/ảnh với tổng số lượng đúng phần việc. BQL được dừng riêng phần hoặc cả đơn.
- **Business về hủy:** gửi yêu cầu cho BQL; BQL có thể hủy nguyên phần khách chưa xác nhận nhận, kể cả đã bắt đầu/báo bàn giao sau khi xem giải trình. Không hủy phần đã nhận, không hủy lẻ vài chiếc trong một phần; thuê tiếp bằng yêu cầu mới.
- **Data:** QuoteRequest, lời mời, Bid/BidRevision, Order, Allocation, Hold, CancellationRequest và Audit Event cùng transaction tương ứng.
- **Bàn giao:** contract cùng mã lỗi phiên bản/trạng thái/Hold, hộp yêu cầu, bảng so sánh, tiến độ và màn BQL với cờ bất thường/lý do/lịch sử. Không có backend BQL thứ hai tự sửa giá/trạng thái; không tự kết luận gian lận bằng thuật toán.
- **Nghiệm thu:** các trạng thái bắt buộc; chốt/sửa/Hold/hủy đồng thời có kết quả hợp lệ và không có đơn nửa chừng; phần A vẫn tiếp tục khi chỉ B bị dừng.

## traceability — Lô, nhật ký và QR

- **Controller:** tạo lô, quản lý mốc/ảnh, xem truy xuất công khai và QR; BQL ghi nhận kiểm tra định kỳ.
- **Business:** lô thuộc một xưởng và một sản phẩm; lô gắn tối đa một phần phân bổ hoặc không gắn đơn. Một phần có nhiều lô. Sản phẩm, phần việc và nguồn hồ sơ đều đúng xưởng.
- **Business về nội dung:** xưởng tự đăng/sửa nhật ký, không có hàng chờ duyệt. Giữ lịch sử và ảnh cần cho kiểm tra. QR không chứa dữ liệu riêng của buyer/giá trị đơn.
- **Data:** ProductionBatch, ProductionMilestone, ảnh, mã công khai ổn định, liên kết phần việc, hồ sơ nguồn và lịch sử chỉnh sửa.
- **Bàn giao:** dữ liệu lô/số lượng để quotations kiểm tra bàn giao, timeline và QR thật cho TV1 dựng trang công khai; form BQL ghi nhận lần kiểm tra lô, kết quả/ghi chú/lịch sử để BQL và chủ xưởng xem theo quyền.
- **Nghiệm thu:** hai xưởng cùng đơn vẫn có lô/QR riêng; quét đúng lô; không gắn lô của xưởng khác hoặc chia một lô cho nhiều phần phân bổ.

## Các phần dùng chung và phối hợp

- TV2 điều phối kết nối database, Session, lỗi HTTP, kiểm tra cấu hình, middleware bảo vệ và migration. TV3 sở hữu quy tắc transaction của quotations/traceability và phối hợp mọi thay đổi schema liên quan với TV2.
- Audit là cách ghi lịch sử dùng chung, mỗi module ghi cùng nghiệp vụ của mình; BQL chỉ đọc dữ liệu được cấp quyền. Không tạo một lần gọi mạng riêng để ghi Audit khi chốt đơn.
- TV1 điều phối contract FE; TV2/TV3 cung cấp request/response/mã lỗi và ví dụ cho phần mình. Một thay đổi contract phải cập nhật caller liên quan trong cùng đợt tích hợp.
- Hạ tầng public/nhà cung cấp còn chờ lựa chọn Q29. Không tự mua hoặc triển khai dịch vụ khi Q29 còn chưa chọn.
