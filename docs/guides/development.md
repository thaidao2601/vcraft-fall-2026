# Phát triển local

TV2 chủ trì môi trường/migration; cả ba thành viên cần tự chạy được dự án. Node.js 24, npm, Docker Desktop/Linux engine; PostgreSQL 17 được khởi động bằng compose. Lockfile ghi phiên bản dependency thực tế; không thay bằng MySQL.

## Cài và khởi động

Chạy các lệnh từ thư mục gốc. PowerShell:

```powershell
Copy-Item .env.example .env
docker compose up -d --wait db
npm ci --ignore-scripts
npm run db:generate
npm run db:migrate
$env:SEED_DEMO='true'
npm run db:seed
npm run dev
```

Chỉ tạo `.env` lần đầu, không ghi đè cấu hình đang dùng. Trên Bash thay dòng bật demo bằng `SEED_DEMO=true npm run db:seed`. `npm ci --ignore-scripts` cài đúng lockfile; Prisma được generate tường minh ở bước kế tiếp. Không cần npm toàn cục cho từng workspace.

- Web: http://localhost:5173, API: http://127.0.0.1:3001/api/health. Vite proxy `/api`, dùng cùng cookie/origin.
- `Ctrl+C` dừng FE/BE; `docker compose stop db` dừng DB và giữ volume. Không dùng `down -v` để dừng thông thường.
- Seed tạo BQL/buyer/hai xưởng đã duyệt/một chờ duyệt, sáu sản phẩm và lô có nhật ký, một RFQ có hai báo giá. Email/mật khẩu trong README. Chạy lại không xóa dữ liệu hoặc tạo lại sản phẩm cùng tên; không ghi đè mật khẩu tài khoản đã có.
- Dữ liệu demo là hư cấu, hình minh họa được tự tạo, không dùng tên/chứng nhận của xưởng thật.
- RFQ mẫu có hạn giao tính từ lần seed đầu. Nếu đã hết hạn hoặc đã được dùng để chốt, tạo RFQ mới để chạy lại demo; seed không viết lại cam kết cũ.

## Cấu hình

| Biến                         | Local / ý nghĩa                                                                                                       |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| DATABASE_URL                 | PostgreSQL `vcraft` qua loopback:5432                                                                                 |
| TEST_DATABASE_URL            | Database riêng kết thúc `_test`; prepare chỉ chấp nhận localhost/127.0.0.1                                            |
| SESSION_SECRET               | Ít nhất 32 ký tự; giá trị mẫu chỉ local. Public cần secret ngẫu nhiên riêng                                           |
| PUBLIC_BASE_URL              | Origin người dùng mở web; dev là http://localhost:5173, thử build là http://localhost:3001                            |
| MEDIA_ROOT                   | `.data/media`, đường dẫn tuyệt đối cũng được. Không đặt trong dist                                                    |
| PORT / NODE_ENV              | 3001 / development; production yêu cầu URL HTTPS và secret riêng                                                      |
| WEB_PORT                     | Cổng Vite local, mặc định 5173; đổi cùng PUBLIC_BASE_URL khi cần                                                      |
| SEED_DEMO                    | Chỉ `true` mới nạp minh họa; production từ chối seed                                                                  |
| ADMIN_EMAIL / ADMIN_PASSWORD | Chỉ dùng khi chạy `npm run admin:create`, password tối thiểu 12 ký tự; không commit hoặc dùng tài khoản demo ở public |

Biến môi trường tiến trình ưu tiên hơn `.env`. Dữ liệu phiên nằm trong PostgreSQL; file ảnh ở MEDIA_ROOT với UUID-master.webp/UUID-thumb.webp. Không sửa cấu hình chứa bí mật trong tài liệu hoặc Git.

Vite đọc PORT/WEB_PORT từ `.env` khi chạy dev để proxy đúng cổng API. `npm run build` luôn đặt chế độ production cho quá trình đóng gói React, độc lập với NODE_ENV của local/kiểm thử; cấu hình chạy server vẫn lấy từ môi trường lúc khởi động.

## Lệnh và nơi làm việc

| Lệnh                    | Kết quả                                                                                  |
| ----------------------- | ---------------------------------------------------------------------------------------- |
| npm run dev             | React/Vite và Express theo dõi thay đổi                                                  |
| npm run db:generate     | Generate Prisma client vào apps/server/src/generated, không commit thư mục sinh          |
| npm run db:migrate      | Áp dụng migration đã lưu; không reset                                                    |
| npm run db:test:prepare | Tạo DB kiểm thử local nếu chưa có và áp migration                                        |
| npm test                | Kiểm thử HTTP + PostgreSQL riêng; giữ dữ liệu fixture có mã duy nhất để điều tra khi lỗi |
| npm run typecheck       | Kiểm tra TypeScript của FE, BE, contract và scripts                                      |
| npm run check           | Format, tài liệu, kiến trúc, TypeScript, test và build; dừng ngay khi lỗi                |
| npm run build           | dist/web và dist/server/main.js, admin.js                                                |
| npm start               | Express phục vụ bản build React + API tại cổng 3001                                      |
| npm run admin:create    | Tạo BQL từ biến môi trường; từ chối email đã tồn tại, không tự nâng quyền                |

TV1 làm `apps/web/src`; TV2/TV3 theo [modules](../architecture/modules.md). Controller đọc input/actor, business giữ quyền và quy tắc, data query Prisma. Import liên module qua public.ts; không query DB từ UI/controller. Kiểu đầu vào và view dùng chung ở packages/contracts; routes/lỗi/ví dụ ở [HTTP](../reference/http.md).

Trước bàn giao chạy `npm run db:test:prepare` rồi `npm run check`; sửa định dạng bằng `npm run format`. Xem [quy ước làm việc chung](../../CONTRIBUTING.md) để phối hợp sau khi pull. Workflow CI chạy cùng lệnh check trên PostgreSQL riêng. Cấu hình action theo hướng dẫn chính thức [checkout](https://github.com/actions/checkout) và [setup-node](https://github.com/actions/setup-node); kết quả GitHub thực tế chỉ có sau khi nhóm push và xem run.

## Thay schema mà không phá việc của nhau

1. TV2 điều phối, TV3 gửi thay đổi quotations/traceability. Sửa schema trên nhánh công việc, tạo migration mới bằng `node node_modules/prisma/build/index.js migrate dev --name ten_thay_doi` trên DB phát triển riêng.
2. Đọc SQL, bổ sung CHECK/partial index nếu cần; không sửa migration đã được người khác áp dụng.
3. Generate client, cập nhật contracts/caller/seed, áp migration vào test DB và chạy kiểm thử trước tích hợp.
4. Thành viên nhận thay đổi chạy db:generate và db:migrate. Không dùng migrate reset/db push để xử lý xung đột dữ liệu chung.

## Lỗi thường gặp

| Hiện tượng                         | Cách xử lý                                                                                                                                                                                        |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Không kết nối 5432                 | Bật Docker Desktop, `docker compose ps`, `docker compose up -d --wait db`; kiểm tra cổng đã bị phần mềm khác chiếm chưa                                                                           |
| Thiếu Prisma client                | Chạy db:generate sau cài dependencies/đổi schema                                                                                                                                                  |
| Test báo thiếu bảng                | Chạy db:test:prepare; TEST_DATABASE_URL phải khác database app                                                                                                                                    |
| Xưởng không đăng sản phẩm/chào giá | Gửi hồ sơ có ảnh/phân loại, dùng BQL duyệt; không sửa role trên client                                                                                                                            |
| CSRF hoặc phiên hết hạn            | Tải lại trang/đăng nhập; fetch đọc /auth/session để nhận token mới                                                                                                                                |
| Báo giá đã đổi / 409               | Tải báo giá mới, xem lại và chia lại; không tự retry bằng revision mới                                                                                                                            |
| QR điện thoại mở localhost         | Localhost trên điện thoại là chính điện thoại. Dev mặc định chỉ bind loopback; dùng website public hoặc chủ động cấu hình Vite `--host`, proxy và PUBLIC_BASE_URL thành IP LAN khi demo cùng mạng |
| Nền bản đồ không tải               | Danh sách xưởng vẫn hoạt động. Kiểm tra kết nối tới tile.openstreetmap.org; giữ attribution, không tải hàng loạt                                                                                  |

Chưa chọn hoặc mua hạ tầng Q29. Xem [hướng dẫn public](deployment.md) khi local đã đạt.
