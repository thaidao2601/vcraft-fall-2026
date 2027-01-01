# Giao việc tuần 1 — FE, BE1, BE2

**BE2 đã hoàn thành ba nhiệm vụ trên máy local.** Xem [kết quả bàn giao BE2](#bàn-giao-be2) và [kết quả kiểm tra bộ khung](../quality/verification.md). FE và BE1 cập nhật riêng các mục mình phụ trách.

**Mục tiêu cuối tuần** — Cả ba tự chạy được dự án. FE và BE1 trình diễn đăng ký, đăng nhập, gửi hồ sơ có ảnh và đăng xuất qua API thật. BE2 bàn giao ví dụ API và kiểm thử chốt yêu cầu báo giá 5.000 cốc trên PostgreSQL.

| Người phụ trách   | Việc 01                   | Việc 02               | Việc 03                       |
| ----------------- | ------------------------- | --------------------- | ----------------------------- |
| [FE · TV1](#fe)   | Bố cục và điều hướng      | Đăng ký, đăng nhập    | Form chung và xem trước ảnh   |
| [BE1 · TV2](#be1) | Môi trường và dữ liệu mẫu | Phiên và phân quyền   | Upload và xử lý ảnh           |
| [BE2 · TV3](#be2) | Mô hình dữ liệu           | Contract và ví dụ API | Dữ liệu và kiểm thử 5.000 cốc |

Chọn vai trò trong bảng để đến phần việc của mình. Đánh dấu từng ô khi làm xong bước đó. Một nhiệm vụ hoàn thành khi đủ ba ô và đạt tiêu chí bên dưới. Tra mã trong ngoặc ở [kế hoạch chung](work-breakdown.md) và [quyết định Q19–Q28](../decisions/question-choices.md).

## Bắt đầu chung

1. Lấy mã từ `main`, tạo nhánh riêng theo [quy ước làm việc](../../CONTRIBUTING.md). Đọc [phạm vi](../requirements/scope.md) và [phân công module](../architecture/modules.md) liên quan.
2. Tự cài Node.js 24, npm và Docker. Làm theo [hướng dẫn local](../guides/development.md) để tạo `.env` lần đầu, chạy PostgreSQL, cài thư viện, sinh Prisma Client, áp dụng migration và nạp dữ liệu mẫu.
3. Chạy `npm run dev`, thử các [tài khoản demo](../../README.md). Từ thư mục gốc, mở terminal thứ hai và chạy `npm run db:test:prepare` rồi `npm run check`. Dùng DB kiểm thử riêng có tên kết thúc bằng `_test`.
4. Mỗi người tự báo kết quả trên máy mình. Nếu bị chặn, gửi mã việc, lệnh hoặc bước gây lỗi và thông báo lỗi đã ẩn thông tin riêng cho người phối hợp. Trong lúc chờ, tiếp tục phần độc lập.

## FE

### FE-W1-01 — Hoàn thiện bố cục và điều hướng

**Mục tiêu** — Người dùng tìm được đúng khu vực làm việc trên cả điện thoại và máy tính.

- **Có sẵn** — Header, footer, menu theo vai trò và các đường dẫn công khai, riêng tư.
- **Nơi làm** — [Layout.tsx](../../apps/web/src/ui/Layout.tsx), [main.tsx](../../apps/web/src/main.tsx), [styles.css](../../apps/web/src/styles.css).
- **Phối hợp** — BE1 xác nhận vai trò trả về từ phiên đăng nhập (`FE-01`).

- [ ] **Thực hiện** — Điều chỉnh đầu trang, chân trang và menu cho màn hình hẹp. Làm nổi bật trang đang mở và mục đang được chọn bằng phím Tab.
- [ ] **Kiểm thử** — Mở trang chủ, đăng nhập và `/khong-gian` ở màn hình hẹp và rộng. Dùng Tab và Enter để đi qua menu, lần lượt thử khách vãng lai và ba vai trò.
- [ ] **Bàn giao** — Gửi ảnh màn hình desktop/mobile kèm danh sách trang và vai trò đã thử.

**Đạt khi** khách vãng lai được dẫn đến đăng nhập khi mở trang riêng. Tại `/khong-gian`, khách hàng vào danh sách yêu cầu, nghệ nhân vào hồ sơ xưởng, Ban quản lý (BQL) vào duyệt hồ sơ. Menu dùng được bằng bàn phím và trang không tràn ngang.

### FE-W1-02 — Hoàn thiện giao diện xác thực

**Mục tiêu** — Người dùng tự đăng ký, đăng nhập lại và nhận đúng thông báo khi thao tác thất bại.

- **Có sẵn** — Form xác thực, đọc phiên khi tải trang, bảo vệ trang riêng và hàm gọi API kèm CSRF.
- **Nơi làm** — [Auth.tsx](../../apps/web/src/features/identity/Auth.tsx), [http.ts](../../apps/web/src/http.ts), [forms.tsx](../../apps/web/src/ui/forms.tsx).
- **Phối hợp** — Cùng BE1 thống nhất dữ liệu phiên và lỗi ở BE1-W1-02 (`FE-02`, `ID-01`, `FND-02`).

- [ ] **Thực hiện** — Hoàn thiện nhãn, kiểm tra đầu vào, thông báo lỗi từng trường và trạng thái đang gửi. Chỉ cho đăng ký khách hàng hoặc đại diện xưởng. Lấy vai trò từ phản hồi API.
- [ ] **Kiểm thử** — Đăng ký mới cả hai vai trò, tải lại trang, đăng xuất rồi đăng nhập lại. Thử email trùng, mật khẩu sai, trường thiếu và mở lại đường dẫn riêng sau đăng xuất.
- [ ] **Bàn giao** — Gửi các bước demo tài khoản mới và bảng ngắn ghi lỗi API cùng thông báo người dùng nhìn thấy.

**Đạt khi** tải lại vẫn đúng tài khoản, đăng xuất mất quyền vào trang riêng, nhập sai có hướng dẫn sửa và API báo lỗi thì giao diện không báo thành công.

### FE-W1-03 — Hoàn thiện form chung và xem trước ảnh

**Mục tiêu** — Nghệ nhân xem được ảnh vừa chọn trước khi gửi hồ sơ và nhận biết ảnh đã lưu sau khi tải lại.

- **Có sẵn** — Các thành phần `ActionForm`, `Loading`, `Empty` và `ErrorBox` dùng chung. `ImageFields` hiển thị ảnh đã lưu, `collectImages` gửi nhiều ảnh.
- **Nơi làm** — [forms.tsx](../../apps/web/src/ui/forms.tsx), [http.ts](../../apps/web/src/http.ts), [ManageWorkshops.tsx](../../apps/web/src/features/workshops/ManageWorkshops.tsx).
- **Phối hợp** — BE1 cung cấp giới hạn ảnh và ví dụ lỗi từ BE1-W1-03. BE1 và BE2 dùng lại form chung từ tuần 2 (`MED-01`, `FND-02`).

- [ ] **Thực hiện** — Bổ sung xem trước nhiều ảnh mới, cập nhật khi chọn lại, phân biệt ảnh mới với ảnh đã lưu. Hiển thị trạng thái trống, đang tải, đang gửi và lỗi tải ảnh ngay trên form hồ sơ.
- [ ] **Kiểm thử** — Chọn hai ảnh, đổi lựa chọn rồi gửi hồ sơ đủ thông tin và chuyên môn. Tải lại trang, thử tệp sai định dạng và đổi sang tài khoản không có quyền xem ảnh riêng.
- [ ] **Bàn giao** — Gửi ảnh chụp trước khi gửi, sau khi lưu và khi xảy ra lỗi, kèm cách dùng thành phần chọn ảnh cho các form khác.

**Đạt khi** ảnh xem trước khớp với lựa chọn cuối, ảnh sau khi lưu được đọc từ API, ảnh riêng không hiện cho người thiếu quyền và người dùng hiểu cách xử lý lỗi.

## BE1

### BE1-W1-01 — Chuẩn hóa môi trường và dữ liệu mẫu

**Mục tiêu** — Mỗi người có thể tự dựng dự án trên máy mình từ mã trong Git.

- **Có sẵn** — Cấu hình PostgreSQL, hai migration, lệnh tạo DB kiểm thử và dữ liệu demo.
- **Nơi làm** — [compose.yaml](../../compose.yaml), [.env.example](../../.env.example), [scripts](../../scripts/), [hướng dẫn local](../guides/development.md).
- **Phối hợp** — FE và BE2 tự cài, báo kết quả hoặc bước bị lỗi. BE1 xử lý vướng mắc chung và điều phối migration với BE2 (`FND-01`).

- [ ] **Thực hiện** — Chạy quy trình cài đặt trên DB local riêng. Bổ sung bước còn thiếu và cách xử lý lỗi thực tế về phiên bản, cổng, Docker hoặc Prisma vào hướng dẫn.
- [ ] **Kiểm thử** — Trên DB demo mới, chạy seed hai lần. Dừng DB bằng `docker compose stop db`, mở lại bằng `docker compose up -d --wait db` để giữ dữ liệu. Khởi động lại ứng dụng, kiểm tra `/api/health`, đăng nhập và mở lại ảnh mẫu.
- [ ] **Bàn giao** — Ghi lệnh đã chạy, kết quả trước/sau lần seed thứ hai và cách khắc phục lỗi nếu có.

**Đạt khi** API trả `ok`, seed giữ nguyên 5 tài khoản, 3 xưởng, 6 sản phẩm, 6 lô và 1 yêu cầu báo giá trên DB demo mới. Khởi động lại vẫn đọc được dữ liệu và ảnh. Việc xác nhận đủ ba máy được chốt chung cuối tuần.

### BE1-W1-02 — Hoàn thiện xác thực, phiên và phân quyền

**Mục tiêu** — API xác định đúng người dùng và quyền thao tác trong suốt phiên đăng nhập.

- **Có sẵn** — API đăng ký, đăng nhập, đọc phiên, đăng xuất, phiên PostgreSQL và kiểm tra CSRF.
- **Nơi làm** — [identity](../../apps/server/src/modules/identity/), [security](../../apps/server/src/security/), [errors.ts](../../apps/server/src/errors.ts), [contract tài khoản](../../packages/contracts/src/identity.ts), [kiểm thử HTTP](../../apps/server/tests/app.test.ts).
- **Phối hợp** — FE dùng phản hồi ở FE-W1-02. BE2 đối chiếu quyền chào giá của xưởng chưa duyệt (`ID-01`, `FND-02`, Q22).

- [ ] **Thực hiện** — Thêm kiểm thử đăng ký trùng email. Bổ sung ví dụ phiên và lỗi đăng nhập, email trùng, CSRF vào [tài liệu HTTP](../reference/http.md). Thống nhất với FE cách hiển thị từng lỗi.
- [ ] **Kiểm thử** — Dùng `npm test` để kiểm tra đăng ký hai vai trò, thử đăng ký `ADMIN`, gửi yêu cầu thiếu CSRF, dùng lại phiên đã đăng xuất và thử đăng sản phẩm/chào giá bằng xưởng chưa duyệt.
- [ ] **Bàn giao** — Gửi ví dụ JSON đã ẩn dữ liệu riêng, kết quả kiểm thử và bảng thao tác được phép/bị chặn theo vai trò.

**Đạt khi** đăng ký và đăng nhập hợp lệ tạo phiên dùng được, đăng xuất vô hiệu hóa phiên cũ. Email trùng trả `409` và không tạo thêm tài khoản. API chặn thao tác trái quyền và không trả mật khẩu hay giá trị băm.

### BE1-W1-03 — Hoàn thiện upload và xử lý ảnh

**Mục tiêu** — Một lượt upload lưu đủ ảnh hợp lệ hoặc dọn sạch kết quả của lượt bị lỗi.

- **Có sẵn** — API `POST /api/media`, xử lý WebP, lưu thông tin ảnh, kiểm tra quyền đọc và các test tệp giả, quá số ảnh.
- **Nơi làm** — [media](../../apps/server/src/modules/media/), [contract ảnh](../../packages/contracts/src/media.ts), [kiểm thử HTTP](../../apps/server/tests/app.test.ts), [tài liệu HTTP](../reference/http.md).
- **Phối hợp** — Cung cấp cho FE tên trường `images`, cấu trúc phản hồi và lỗi `413`, `415`, `404` để hoàn thành FE-W1-03 (`MED-01`).

- [ ] **Thực hiện** — Thêm test gửi một ảnh hợp lệ rồi một tệp hỏng trong cùng lượt. So sánh danh sách tệp và bản ghi `MediaAsset` trước và sau lần gửi. Sửa cách lưu và dọn ảnh nếu test phát hiện sai lệch.
- [ ] **Kiểm thử** — Gửi nhiều ảnh JPEG, PNG hoặc WebP, thử vượt từng giới hạn 8 ảnh/lượt, 5 MiB/ảnh, 40 triệu pixel/ảnh. Đọc ảnh riêng bằng chủ ảnh, BQL và người ngoài.
- [ ] **Bàn giao** — Gửi test mới, kết quả `npm test`, ví dụ phản hồi thành công và lỗi cho FE.

**Đạt khi** cạnh dài ảnh chính tối đa 1.600 px, ảnh thu nhỏ tối đa 420 px. Lượt lỗi không để lại tệp hay bản ghi mới, người ngoài không đọc được ảnh riêng của hồ sơ chờ duyệt.

## BE2

### BE2-W1-01 — Hoàn thiện mô hình dữ liệu giao dịch và truy xuất

**Mục tiêu** — Xác định rõ dữ liệu nào được lưu khi chốt đơn và nơi kiểm tra từng quy tắc.

- **Có sẵn** — Schema Prisma, hai migration, sơ đồ quan hệ và các quy tắc nghiệp vụ giao dịch, truy xuất.
- **Nơi làm** — [schema.prisma](../../apps/server/prisma/schema.prisma), [migrations](../../apps/server/prisma/migrations/), [quotations](../../apps/server/src/modules/quotations/), [traceability](../../apps/server/src/modules/traceability/), [mô hình dữ liệu](../architecture/data-model.md).
- **Phối hợp** — BE1 điều phối thay đổi schema. Chỉ tạo migration mới khi có thiếu sót thực tế, giữ nguyên migration đã áp dụng (`DB-01`, Q23–Q28).

- [x] **Thực hiện** — Lập bảng gồm quy tắc, nơi kiểm tra (DB hoặc tầng nghiệp vụ) và test tương ứng. Theo dõi từ yêu cầu báo giá, lời mời, báo giá và phiên bản đến đơn hàng, phân bổ, lô và mốc sản xuất. Ghi rõ phạm vi áp dụng của từng lần tạm dừng và yêu cầu hủy.
- [x] **Kiểm thử** — Dùng dữ liệu của bộ test để lần từ một phân bổ về phiên bản báo giá đã chốt và từ lô về hồ sơ xưởng nguồn. Đối chiếu khóa ngoại, ràng buộc duy nhất, `CHECK` và điều kiện chuyển trạng thái.
- [x] **Bàn giao** — Gửi bảng đối chiếu và cập nhật phần thiếu trong tài liệu mô hình. Nêu rõ sai lệch, cách xử lý và migration nếu có.

**Đạt khi** chỉ ra được cách giữ nguyên giá đã chốt, cách ngăn tạo hai đơn cho một yêu cầu và cách kiểm tra mỗi lần tạm dừng có đúng một đích. Một phân bổ có thể có nhiều lô, mỗi lô gắn tối đa một phân bổ.

### BE2-W1-02 — Chuẩn hóa contract và ví dụ API

**Mục tiêu** — FE có thể tạo yêu cầu, đọc báo giá, gửi lựa chọn và hiểu lỗi bằng ví dụ chạy được.

- **Có sẵn** — Schema kiểm tra đầu vào, kiểu dữ liệu trả về, các API báo giá và truy xuất, ví dụ JSON.
- **Nơi làm** — [quotations.ts](../../packages/contracts/src/quotations.ts), [traceability.ts](../../packages/contracts/src/traceability.ts), [tài liệu HTTP](../reference/http.md), [Requests.tsx](../../apps/web/src/features/quotations/Requests.tsx).
- **Phối hợp** — FE đối chiếu dữ liệu gửi lên và lỗi cần hiển thị. BE1 xác nhận cách lấy phân loại, phiên và quyền của xưởng (`DB-01`, `FND-02`).

- [x] **Thực hiện** — Cập nhật ví dụ tạo yêu cầu, chào giá, sửa và chốt. Hướng dẫn lấy ID và chọn ngày giao theo ngày chạy để ví dụ dùng được lâu dài. Khi sửa, gửi `expectedRevisionId` của bản hiện tại. Khi chốt, gửi `bidId` cùng `bidRevisionId` mà khách đã xem. Ghi rõ mã lỗi và cách FE xử lý.
- [x] **Kiểm thử** — Thử ví dụ với ID thật trên máy local. Dùng ngày giao từ hôm nay đến hạn khách yêu cầu, số lượng JSON kiểu số nguyên và giá VND dạng chuỗi chữ số. So sánh phản hồi truy xuất của khách vãng lai và chủ xưởng.
- [x] **Bàn giao** — Gửi liên kết ví dụ đã chạy được cho FE, kèm phản hồi thành công, lỗi sai tổng, vượt số lượng chào và phiên bản báo giá cũ.

**Đạt khi** FE dùng được ví dụ mà không phải đoán trường dữ liệu. Báo giá đổi thì khách phải xem lại trước khi chốt. Truy xuất công khai không lộ thông tin khách hàng, phân bổ hoặc lịch sử riêng.

### BE2-W1-03 — Tạo dữ liệu và kiểm thử yêu cầu 5.000 cốc

**Mục tiêu** — Chứng minh hai xưởng cùng nhận một đơn đúng số lượng và hai lần chốt đồng thời chỉ tạo một đơn.

- **Có sẵn** — [Seed demo](../../scripts/seed.ts) tạo yêu cầu **3.000 cốc**, mỗi xưởng chào tối đa 2.000. Bộ test đã có các hàm tạo yêu cầu, chào giá và chốt đồng thời.
- **Nơi làm** — [app.test.ts](../../apps/server/tests/app.test.ts), [contracts.test.ts](../../apps/server/tests/contracts.test.ts), [xử lý chốt](../../apps/server/src/modules/quotations/business/requests.ts), [transaction](../../apps/server/src/db.ts).
- **Phối hợp** — BE1 xác nhận DB kiểm thử riêng. FE dùng kết quả dưới đây để chuẩn bị giao diện tuần 2 (`DB-01`, chuẩn bị cho `QTE-03`).

- [x] **Thực hiện** — Thêm dữ liệu riêng trong test cho yêu cầu **5.000 cốc**. Xưởng A chào tối đa 3.000, B chào tối đa 2.000. Tạo ngày giao hợp lệ theo ngày chạy test. Giữ nguyên seed demo 3.000 cốc.
- [x] **Kiểm thử** — Chạy các trường hợp dưới đây bằng `npm test`. Thử các lỗi trước khi chốt thành công hoặc tạo yêu cầu riêng cho mỗi trường hợp. Gắn số lượng theo ID xưởng, tránh phụ thuộc thứ tự trả về.
- [x] **Bàn giao** — Gửi mã kiểm thử, kết quả từng trường hợp và giải thích cách transaction ngăn chốt trùng.

| Trường hợp                                                        | Xưởng A | Xưởng B | Kết quả mong đợi                                   |
| ----------------------------------------------------------------- | ------: | ------: | -------------------------------------------------- |
| Thiếu tổng                                                        |   2.999 |   2.000 | `422 INVALID_ALLOCATION`                           |
| Đủ tổng nhưng A vượt số lượng chào                                |   3.001 |   1.999 | `422 CAPACITY_EXCEEDED`                            |
| A đã sửa, khách gửi ID phiên bản cũ                               |   3.000 |   2.000 | `409 BID_CHANGED`                                  |
| Dùng đúng phiên bản mới nhất                                      |   3.000 |   2.000 | Một đơn có hai phân bổ, lưu đúng phiên bản đã chọn |
| Gửi đồng thời hai lần cùng lựa chọn hợp lệ trên yêu cầu chưa chốt |   3.000 |   2.000 | Cùng ID đơn, chỉ một sự kiện `ORDER_ACCEPTED`      |

**Đạt khi** các trường hợp trên đều đúng, lần chốt lỗi không tạo đơn hoặc phân bổ dở dang và chạy lại test không làm đổi dữ liệu demo. Giới hạn số lượng áp dụng cho từng báo giá.

### Bàn giao BE2

Chạy trên Windows, Node.js 24 và PostgreSQL 17 bằng Docker Compose. Đã áp dụng hai migration có sẵn, chạy `npm run dev`, kiểm tra `/api/health` và đăng nhập đủ 5 tài khoản demo. `npm run db:test:prepare` và `npm run check` đạt trên `vcraft_test`, gồm 23/23 kiểm thử và build. Chưa có lỗi chặn BE2. Cảnh báo của pg và Rollup/Zod đã có trong [bản gốc](../quality/verification.md).

| Mã việc   | Bàn giao                                                                                                                                                                            | Kết quả kiểm tra local                                                                                                                                                                                                                                     |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| BE2-W1-01 | [Quy tắc, nơi kiểm tra và test](../architecture/data-model.md#ràng-buộc-giao-dịch-và-truy-xuất)                                                                                     | Đọc lại giá, phiên bản và hồ sơ từ phân bổ. Lần từ hai lô về đúng xưởng nguồn. DB từ chối đơn trùng, FK sai, tạm dừng và hủy có 0 hoặc 2 đích. Không cần migration mới                                                                                     |
| BE2-W1-02 | [Sáu bước gọi API và lỗi cho FE](../reference/http.md#chốt-5000-cốc-với-hai-xưởng)                                                                                                  | Đã chạy với ba phiên HTTP và ID thật. Bổ sung `bidId` của phiên bản, đích của lệnh dừng và `TraceView.publicUrl` vào kiểu dùng chung cho khớp JSON. Khách vãng lai không thấy phân bổ và lịch sử mà chủ xưởng xem được                                     |
| BE2-W1-03 | [Test HTTP](../../apps/server/tests/app.test.ts), [contract](../../apps/server/tests/contracts.test.ts), [cách ngăn chốt trùng](../architecture/data-model.md#đồng-thời-và-chỉ-mục) | `npm test` đạt cả 5 dòng trong bảng trên. Ba lỗi trả đúng mã, không tạo đơn, phân bổ hay sự kiện chốt. Chốt bản mới lưu hai phần 3.000 và 2.000, tổng 303.000.000 VND. Hai lần chốt đồng thời trên yêu cầu mới trả cùng ID và chỉ ghi một `ORDER_ACCEPTED` |

Để trình diễn, chạy `npm test` và xem nhóm **5.000 cốc cho hai xưởng**. Mỗi lần chạy tạo yêu cầu riêng trong DB kiểm thử. Yêu cầu demo 3.000 cốc vẫn ở `BIDDING` với hai báo giá tối đa 2.000 chiếc mỗi xưởng.

## Phối hợp và chốt tuần

| Mốc       | Việc cần thống nhất                                                                                                      |
| --------- | ------------------------------------------------------------------------------------------------------------------------ |
| Đầu tuần  | Cả ba báo kết quả chạy local, bắt đầu việc 01 của mình. BE1 hỗ trợ lỗi cài đặt trong khi FE làm bố cục, BE2 đọc mô hình. |
| Giữa tuần | FE và BE1 demo đăng nhập, thống nhất lỗi upload. BE2 gửi ví dụ giao dịch cho FE, trao đổi thay đổi DB với BE1 nếu có.    |
| Cuối tuần | Cả ba chạy lại kiểm tra trên bản đã tích hợp, trình diễn kết quả và ghi rõ vấn đề còn ảnh hưởng tuần 2.                  |

BE1 phụ trách phần phiên và ảnh, BE2 phụ trách phần giao dịch trong `app.test.ts` và `docs/reference/http.md`. Báo nhau trước khi sửa hàm dùng chung. Khi đổi contract, cập nhật đồng thời phía gọi, phía xử lý, ví dụ và test liên quan.

- [ ] **FE + BE1** — Đăng ký đại diện xưởng → điền hồ sơ, chọn chuyên môn và ảnh → gửi BQL → thấy hồ sơ chờ duyệt → tải lại vẫn thấy ảnh → đăng xuất mất quyền vào trang riêng. Đăng nhập lại để xác nhận phiên mới. Thử thêm khách hàng và BQL.
- [x] **BE2** — Đã chạy trên máy local và ghi [kết quả](#bàn-giao-be2) cho ca 5.000 cốc, giải thích ba trường hợp lỗi và cho thấy hai lần chốt hợp lệ đồng thời chỉ tạo một đơn.
- [ ] **Cả ba** — Từng người chạy `npm run db:test:prepare` rồi `npm run check` trên máy mình. Ghi kết quả cho từng mã việc. Nếu còn lỗi chặn, để trống ô tương ứng và ghi người xử lý, bước tái hiện, ảnh hưởng.

**Mẫu bàn giao** — `Mã việc | Đã làm | Cách kiểm tra và kết quả | Ảnh hoặc commit nếu có | Lỗi còn mở và người xử lý`. Không đưa `.env`, mật khẩu, cookie, token, dữ liệu local hay tệp sinh tự động vào Git.

Tuần 1 dùng hồ sơ xưởng để thử phiên và ảnh. Luồng duyệt hồ sơ đầy đủ và giao diện chốt đơn thuộc tuần 2. Triển khai công khai chờ quyết định Q29.
