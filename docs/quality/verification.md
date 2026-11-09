# Kiểm chứng bộ khung

Mốc bàn giao local: 09/11/2026. Đây là kết quả thực tế trên máy phát triển, không phải chứng nhận vận hành public hoặc đo tải. Trạng thái kế hoạch TV1–TV3 không được suy ra thành hoàn thành chỉ vì có file.

## Đã chạy

| Kiểm tra                      | Kết quả                                                                                                                                                                                             |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Quy trình chung               | `npm run check` đạt: format, 23 tài liệu, kiến trúc 7 module/62 file, TypeScript, test và build                                                                                                     |
| GitHub Actions                | [Run 42566844833](https://github.com/thaidao2601/vcraft-fall-2026/actions/runs/42566844833) đạt trên commit dae77d7: cài sạch, generate, migrate và toàn bộ check trên Ubuntu/Node 24/PostgreSQL 17 |
| HTTP + PostgreSQL và contract | `npm test`: 13/13 đạt, gồm một suite cha, chín nhóm HTTP và ba kiểm tra contract                                                                                                                    |
| Database                      | Hai migration đã áp dụng vào dev/test; `db:test:prepare` chạy lại không có migration chờ                                                                                                            |
| Dữ liệu demo                  | 5 tài khoản, 3 hồ sơ (2 duyệt/1 chờ), 6 sản phẩm/lô có bốn mốc, 1 RFQ có hai báo giá, tin cộng đồng                                                                                                 |
| Build                         | `npm run build` tạo React production và server; bundle tách React/bản đồ, không có chunk validation rỗng                                                                                            |
| Dependency                    | npm audit báo 0 lỗ hổng tại lần cài/kiểm tra; không thay thế kiểm tra định kỳ                                                                                                                       |
| Container                     | Dockerfile runtime mới nhất build đạt trên Linux từ npm ci; trước đó Compose production db → migrate → app healthy trong project local riêng, Caddy validate đạt                                    |
| Quyền production              | App chạy UID 1000; DB role vcraft_app chỉ DML, thử CREATE TABLE bị từ chối. Lệnh bootstrap BQL chạy được                                                                                            |
| HTTP production nội bộ        | SPA deep link, API 404 JSON, file thiếu 404, cookie Secure/HttpOnly qua giả lập đúng một proxy HTTPS, CSRF và upload hai ảnh đạt                                                                    |
| Tạo lại container             | Phiên PostgreSQL và file ảnh volume vẫn đọc được sau force-recreate app                                                                                                                             |
| Sao lưu/khôi phục             | Dump DB + copy ảnh demo vào nơi riêng; restore DB mới đọc được 5 tài khoản, 6 sản phẩm, ảnh, hồ sơ nguồn, bốn mốc và QR                                                                             |
| Trình duyệt                   | Trang đầu/sản phẩm, đăng nhập buyer, chọn 2.000/1.000 cho RFQ mẫu, trang QR có ảnh; 1440×960 và 390×844 không tràn ngang toàn trang ở các màn kiểm tra                                              |
| Bản đồ                        | Pins từ hai xưởng đã duyệt, popup/trạng thái đón khách và danh sách dùng được. Nền OSM không tải được trong phiên kiểm tra; UI đã có thông báo và phần dự phòng                                     |
| Đề gốc                        | assignment.md giữ nguyên Git blob của vCraft.md gốc: bb2d7cc245c121a01609318fb0af33ed6f9e85c1                                                                                                       |

## Phạm vi kiểm thử tự động

[app.test.ts](../../apps/server/tests/app.test.ts) gọi HTTP thật, dùng phiên/cookie/CSRF và PostgreSQL local có tên kết thúc `_test`. Không dùng database app để dọn dữ liệu. Fixture có ID/email duy nhất; dữ liệu kiểm thử được giữ lại để điều tra lỗi, không reset DB người khác.

- Sai role/CSRF, tự đăng ký ADMIN, logout mất quyền, chưa duyệt không đăng sản phẩm; ảnh riêng và ảnh chéo chủ bị chặn. Kiểm tra file giả/9 ảnh, resize master 1600px/thumbnail 420px.
- Hồ sơ đổi giữ bản duyệt cũ; bản chờ bị thay không được duyệt; giờ đón khách tự cập nhật.
- RFQ cố định sau gửi, lời mời đúng quyền, chỉ thấy báo giá của mình; revision cũ/sai tổng/quá số chào bị chặn. Hai lần chốt đồng thời chỉ một Order và một sự kiện chốt.
- Hold riêng/toàn đơn, giải trình khi bị dừng, không bàn giao thiếu lô, không dùng phần việc xưởng khác. Nhận A/B chưa nhận thì chưa Delivered.
- BQL xét hủy phần HANDED_OVER chưa nhận; giữ phần đã nhận, CLOSED_INCOMPLETE đúng. Không tự duyệt hủy/không hủy phần đã nhận.
- QR PNG và URL đúng base, public không có allocationId/buyer/lịch sử riêng. Nhật ký sửa ngay, ghi kiểm tra định kỳ không tạo hàng chờ duyệt.
- Rút/chào lại, đơn nhận đủ mới Delivered, quyền tạo cờ và tin cộng đồng.
- Sửa báo giá đối đầu chốt; Hold đối đầu chốt; duyệt hủy đối đầu nhận hàng: kết quả tương ứng một thứ tự hợp lệ.
- JSON số lượng/tọa độ không ép boolean/null/chuỗi thành số; tiền VND giữ chuỗi nguyên và page từ URL vẫn được phân tích.
- Chốt lặp lại phải khớp cả bidId/revision/số lượng; JSON riêng không cache. Đăng xuất vẫn hoạt động khi hết hạn mức đăng nhập.
- URL sâu từ thư mục ẩn trả HTML đúng; file thiếu trả 404, JSON sai trả 400; bản thử HTTP không bị CSP ép HTTPS.

## Rà trước khi chia sẻ codebase

Đã dựng bản sao từ đúng các file có thể đưa vào Git trong một thư mục riêng có khoảng trắng và nằm dưới thư mục ẩn, không sao chép `.env`, node_modules, dist, Prisma generated hoặc công cụ riêng của máy gốc. PostgreSQL kiểm tra dùng container/cổng/DB mới, không dùng lại DB phát triển. Các bước đã đạt:

1. `npm ci --ignore-scripts`, generate Prisma, áp hai migration lên DB trống và chuẩn bị DB test riêng.
2. Seed hai lần: giữ nguyên 5 tài khoản, 3 xưởng, 6 sản phẩm, 6 lô, 24 mốc, 1 RFQ, 2 báo giá, 10 ảnh và 48 audit; không tạo trùng.
3. `npm run check` đạt 13/13 kiểm thử. Bản build mở được URL sâu, ảnh WebP, assets và QR đúng base URL; API/file thiếu trả đúng 404.
4. Dev dùng cổng API/Vite tùy chỉnh và proxy đọc được dữ liệu; phiên dev trùng cổng tự dừng, không làm mất phiên đang chạy; Ctrl+C giải phóng cả hai cổng.
5. Docker runtime build đạt với Node 24 trên Linux; các lần cài dependencies sạch báo 0 lỗ hổng. Lockfile không bị npm ci thay đổi.
6. Danh sách file chuẩn bị chia sẻ không chứa dữ liệu local/build/dependencies, mẫu private key/token được dò hoặc đường dẫn máy phát triển. Đề gốc giữ nguyên nội dung. `git diff --check` đạt.

[CONTRIBUTING.md](../../CONTRIBUTING.md) là điểm bắt đầu cho thành viên mới; không phụ thuộc thư mục công cụ riêng của máy đã dựng bộ khung. Đợt rà này giữ nguyên các quyết định nghiệp vụ Q1–Q29.

## Phần cần nhóm tiếp nhận kiểm tra

- HTTPS/domain thật, Caddy/ACME, QR qua mạng ngoài và nhà cung cấp Q29 chưa được nghiệm thu public. Kiểm tra nội bộ cookie theo proxy không thay kiểm tra HTTPS thật.
- Chưa đo sức tải/memory của gói VPS, chưa kiểm tra nhiều thiết bị vật lý hoặc quét QR bằng camera điện thoại. Tile OSM cần kiểm tra lại trên mạng triển khai.
- Lịch sử/hàng chờ giới hạn 100, danh sách xưởng 200, các danh sách khác 20/trang. Màn tạo lô chọn phần việc trong 20 đơn gần nhất; cần mở rộng tìm kiếm/phân trang khi dùng nhiều đơn thật.
- Ảnh minh họa tự tạo, không có ảnh/chứng nhận xưởng thật. Chưa dọn tự động ảnh upload bỏ dở, chưa có phục hồi mật khẩu/thanh toán/giao vận/chat hoặc công suất chung.

Trong quá trình build có cảnh báo chú thích từ Zod/Rollup và cảnh báo deprecation truy vấn từ adapter Prisma/pg khi chạy truy vấn lồng trong transaction; kiểm tra vẫn đạt. Theo dõi khi nâng phiên bản, không tắt cảnh báo để ghi kết quả xanh.

Ảnh chụp kiểm tra local nằm trong `.data/preview`, không commit. [Phân công](../planning/work-breakdown.md) giữ người chủ trì và tiêu chí tiếp nhận; REL-02/public vẫn chờ Q29.
