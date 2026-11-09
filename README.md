# vCraft · Làng gốm Bát Tràng

Triển lãm số, nhật ký và QR theo lô, báo giá mua sỉ cho nhiều xưởng. React/Vite + Express/TypeScript + Prisma/PostgreSQL, một backend chia 7 module; mỗi module có Controller → Business → Data. Production phục vụ FE/BE cùng origin.

## Chạy local

Cần **Node.js 24**, npm và Docker Desktop đang chạy. Thực hiện ở thư mục gốc bằng PowerShell:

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

Mở [vCraft local](http://localhost:5173). Chỉ sao chép `.env` khi chưa có file cấu hình riêng. PostgreSQL nằm trong Docker volume; ảnh nằm trong `.data/media`, không mất khi build lại.

| Vai trò demo    | Email                              | Mật khẩu local  |
| --------------- | ---------------------------------- | --------------- |
| BQL             | admin@vcraft.local                 | VcraftDemo!2026 |
| Khách hàng      | buyer@vcraft.local                 | VcraftDemo!2026 |
| Xưởng đã duyệt  | moc@vcraft.local, lam@vcraft.local | VcraftDemo!2026 |
| Xưởng chờ duyệt | pending@vcraft.local               | VcraftDemo!2026 |

Xưởng, ảnh, giá và vị trí mẫu đều là minh họa. Seed chỉ chạy khi bật tường minh, không chạy ở production. Xưởng mới tự đăng ký; BQL duyệt hồ sơ trước khi được đăng sản phẩm/chào giá.

## Kiểm tra và build

```powershell
npm run db:test:prepare
npm run check
```

`check` chạy format, liên kết tài liệu, kiến trúc module, TypeScript, test và build; dừng khi có lỗi. `npm test` gọi HTTP/PostgreSQL riêng và kiểm tra contract, gồm phân quyền/ảnh, phiên bản hồ sơ, chốt nhiều xưởng, Hold/hủy, QR và tranh chấp đồng thời. Build tạo `dist/web` và `dist/server`; `npm start` phục vụ cả hai tại cổng 3001. Khi thử build local, đặt `PUBLIC_BASE_URL=http://localhost:3001` để QR trỏ đúng bản đang chạy.

## Nơi nhận việc và tra cứu

- [Hướng dẫn phát triển](docs/guides/development.md): cài đặt, cấu hình, lệnh, migration và xử lý lỗi.
- [Quy ước làm việc chung](CONTRIBUTING.md): sau khi pull, nơi sửa code, phối hợp contract/migration và kiểm tra trước push.
- [Phân công TV1/TV2/TV3](docs/planning/work-breakdown.md), [lộ trình 4 tuần + tuần 5 kiểm tra](docs/planning/roadmap.md).
- [Thiết kế và thư mục](docs/architecture/design.md), [7 module](docs/architecture/modules.md), [mô hình dữ liệu](docs/architecture/data-model.md), [HTTP interface](docs/reference/http.md).
- [Kịch bản demo](docs/guides/demo.md), [kết quả kiểm chứng](docs/quality/verification.md), [hướng dẫn public/backup](docs/guides/deployment.md).
- [Đề gốc](docs/requirements/assignment.md), [phạm vi](docs/requirements/scope.md), [Q1–Q29](docs/decisions/question-choices.md), [thuật ngữ](GLOSSARY.md), [toàn bộ tài liệu](docs/README.md).

Hạ tầng/tên miền Q29 vẫn chờ lựa chọn. Có cấu hình Docker/Caddy để chuẩn bị triển khai, chưa có website công khai. Bản đầu chưa có thanh toán, chat, giao vận hoặc điều phối công suất chung giữa nhiều đơn.
