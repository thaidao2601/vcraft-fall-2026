# Làm việc cùng vCraft

Đọc [README](README.md) để chạy dự án và [phân công TV1–TV3](docs/planning/work-breakdown.md) để nhận phần việc. Lịch bốn tuần + tuần 5 dự phòng và các quyết định Q1–Q29 vẫn được giữ nguyên. Tài liệu này là quy ước kỹ thuật để các thành viên phối hợp.

## Lần đầu clone / sau khi pull

Chạy từ thư mục gốc với Node.js 24 và npm; `.nvmrc` ghi major Node, `.npmrc` từ chối phiên bản Node ngoài `engines`. Cả ba dùng cùng package-lock.json.

```powershell
git clone https://github.com/thaidao2601/vcraft-fall-2026.git
cd vcraft-fall-2026
Copy-Item .env.example .env
docker compose up -d --wait db
npm ci --ignore-scripts
npm run db:generate
npm run db:migrate
$env:SEED_DEMO='true'
npm run db:seed
npm run dev
```

Chỉ sao chép `.env` lần đầu. Mỗi máy tự có DB/ảnh; pull mã không mang theo DB và ảnh local của người khác. Dữ liệu demo được tạo lại bằng seed. Sau khi pull thay đổi dependencies/schema, dừng app rồi chạy lại `npm ci --ignore-scripts`, `db:generate`, `db:migrate`; seed không phải lệnh bắt buộc sau mỗi pull.

Không dùng `docker compose down -v`, `migrate reset` hoặc xóa thư mục ảnh để cập nhật bình thường. Nếu cần sửa lỗi môi trường, theo [development](docs/guides/development.md) và giữ dữ liệu đang dùng.

## Sửa đúng nơi

| Phần                            | Nơi sửa                                                                  | Chủ trì                                     |
| ------------------------------- | ------------------------------------------------------------------------ | ------------------------------------------- |
| FE                              | apps/web/src/features theo nghiệp vụ; ui cho phần hiển thị dùng chung    | TV1; TV2/TV3 hỗ trợ form phần mình          |
| BE nền tảng                     | identity, workshops, catalog, community, media                           | TV2                                         |
| BE giao dịch                    | quotations, traceability                                                 | TV3                                         |
| Contract                        | packages/contracts/src theo tên module; index.ts là interface dùng chung | Chủ module phối hợp TV1                     |
| DB                              | apps/server/prisma/schema.prisma và migrations                           | TV2 điều phối; TV3 sở hữu quy tắc giao dịch |
| Demo / công cụ                  | scripts; hình minh họa nguồn ở scripts/fixtures                          | TV2                                         |
| Triển khai                      | Dockerfile, compose.yaml và ops                                          | TV2                                         |
| Yêu cầu / quyết định / kế hoạch | docs theo nhóm thư mục; thuật ngữ ở GLOSSARY.md, ADR ở docs/adr          | Cả nhóm                                     |

- Controller kiểm tra input/phiên và gọi business. Business giữ quyền/quy tắc/transaction, data giữ truy vấn Prisma. Không gọi DB từ controller hoặc React.
- Import sang module backend khác qua `public.ts`, không chọc vào data/business của module khác. Audit chung và thao tác chốt cùng transaction; không gọi HTTP giữa các module trong một backend.
- FE/BE import `@vcraft/contracts`. Sửa schema/kiểu view trong file module tương ứng, cập nhật controller, caller FE, seed và test cùng đợt. Không sửa file generated Prisma.
- Đặt tên theo [GLOSSARY](GLOSSARY.md). Chỉ tách file khi có trách nhiệm rõ; không tạo repository/class chung chỉ để bọc một truy vấn.
- `.editorconfig`, `.gitattributes` và Prettier giữ UTF-8/LF, thụt hai dấu cách trên Windows/Linux. Không đổi định dạng cả file không liên quan trong một đầu việc.

Mỗi đầu việc làm trên nhánh riêng có tên mô tả, phạm vi nhỏ để người chủ trì đọc lại trước khi gộp. Không tự thay quy tắc đã chốt hoặc thêm hạ tầng trả phí; ghi vấn đề và hỏi khi cần quyết định nghiệp vụ/phạm vi mới.

## Migration

Tạo migration mới trên DB phát triển riêng bằng `node node_modules/prisma/build/index.js migrate dev --name ten_thay_doi`. Đọc SQL trước khi gửi; SQL CHECK/partial index thủ công cũng nằm trong migration. Không sửa migration đã được thành viên khác áp dụng. Chạy lại generate/migrate/test; TV2 và TV3 kiểm tra cùng khi thay đổi giao dịch/truy xuất.

Không commit `.env`, token, khóa, dump DB, ảnh upload, node_modules, dist, client generated hoặc thư mục công cụ riêng. Commit schema, migration SQL, lockfile, `.env.example`, mã nguồn và tài liệu liên quan. Ảnh minh họa demo được tạo từ fixture đã có trong Git; không cần gửi thư mục `.data` cho thành viên khác.

## Trước khi push

```powershell
npm run db:test:prepare
npm run check
git status --short
git diff --check
```

`check` dừng ngay nếu format, liên kết tài liệu, chiều phụ thuộc module, TypeScript, test hoặc build lỗi. Chạy `npm run format` để sửa định dạng rồi kiểm tra lại. Test cần PostgreSQL local riêng có tên kết thúc `_test`; CI cũng dùng DB riêng. Các kiểm tra kiến trúc giúp phát hiện import sai tầng, không thay review nghiệp vụ/phân quyền.

Trước commit xem cả file mới và diff, giữ lockfile cùng thay đổi dependencies; không gửi dữ liệu local. Khi bàn giao ghi rõ hành vi thay đổi, cách thử, migration cần chạy và phần còn chưa kiểm chứng. GitHub Actions chạy lại `npm run check`; chỉ coi CI đạt khi có run thành công thực tế sau push. Quyền push/gộp thay đổi do nhóm quản lý.
