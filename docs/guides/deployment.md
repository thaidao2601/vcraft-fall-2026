# Từ local đến website công khai

TV2 chủ trì cấu hình/phát hành/sao lưu; TV1 kiểm tra FE/ảnh/QR qua HTTPS; TV3 kiểm tra migration/giao dịch. Q29 chưa chọn nhà cung cấp/gói/tên miền, nên chưa mua hay deploy public. Local không bị chặn bởi quyết định này.

## Bản đóng gói đã chuẩn bị

```text
Internet → Caddy :80/:443 → Express :3001 → PostgreSQL :5432
                              ├─ dist/web (React)
                              ├─ /api (JSON, quyền, phiên)
                              └─ /api/media (file đã tối ưu, kiểm tra quyền)
```

[Dockerfile](../../Dockerfile) có target build (generate/typecheck/build, công cụ migration) và runtime (dependency chạy app, user node không đặc quyền). [ops/compose.production.yaml](../../ops/compose.production.yaml) dùng các volume riêng cho DB, ảnh, Caddy. Chỉ Caddy mở cổng ra ngoài; app/DB không publish port.

Role `vcraft_owner` chỉ dùng khởi tạo/migration và vận hành DB, không đưa vào app. [init-app-role.sh](../../ops/init-app-role.sh) tạo `vcraft_app` chỉ có CONNECT/USAGE và DML/sequence; default privileges áp cho bảng migration tạo sau. Script chỉ chạy khi volume DB còn trống. Đổi password trong env không đổi password của role đã có; phải lên kế hoạch đổi trên DB và app đồng bộ.

Express production tin đúng một proxy phía trước và dùng cookie Secure. Không mở thẳng app ra Internet hoặc thêm proxy khác mà không cập nhật topology/trust proxy. `PUBLIC_BASE_URL` phải HTTPS; secret mẫu local bị từ chối ở production.

JSON `/api` không cache; ảnh/QR công khai có chính sách cache riêng. CSP chỉ bật nâng cấp HTTPS trong production, cho phép thử bản build qua HTTP local. Referrer-Policy dùng `strict-origin-when-cross-origin` để gửi origin cho máy chủ tile theo chính sách OSM, không gửi đường dẫn trang riêng.

## Khi Q29 đã chọn

Các lệnh dưới đây dùng PowerShell tại thư mục gốc. Đường Linux tương đương, thay cú pháp biến cho đúng shell. DNS tên miền phải trỏ tới máy chủ, mở 80/443 trước khi bật Caddy; chưa có tên miền thì chỉ kiểm tra image/local, không cố cấp chứng chỉ.

```powershell
Copy-Item ops/.env.example ops/.env.production
```

Điền DOMAIN và ba chuỗi hex ngẫu nhiên khác nhau vào file: DB_OWNER_PASSWORD, DB_APP_PASSWORD, SESSION_SECRET. Sinh mỗi giá trị bằng `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` và lưu riêng an toàn. Hex tránh lỗi URL encoding khi ghép DATABASE_URL. File thật được Git/Docker build bỏ qua; không paste secret vào issue/log chung.

```powershell
docker compose --env-file ops/.env.production -f ops/compose.production.yaml build
docker compose --env-file ops/.env.production -f ops/compose.production.yaml up -d --wait
docker compose --env-file ops/.env.production -f ops/compose.production.yaml ps
```

DB khỏe → migrate deploy chạy một lần thành công → app khỏe → Caddy. Xem log migrate nếu app chưa lên; không reset hoặc xóa volume để né lỗi. Có dữ liệu đang dùng thì sao lưu trước khi áp migration. Bản phát hành sau dùng image đã gắn phiên bản/commit cụ thể để truy lại được.

Tạo BQL vận hành đầu tiên bằng môi trường tạm; không nạp seed demo public:

```powershell
$env:ADMIN_EMAIL='dia-chi-bql-cua-nhom@example.com'
# Đặt ADMIN_PASSWORD trong môi trường riêng, tối thiểu 12 ký tự.
docker compose --env-file ops/.env.production -f ops/compose.production.yaml exec -e ADMIN_EMAIL -e ADMIN_PASSWORD app node dist/server/admin.js
Remove-Item Env:ADMIN_PASSWORD -ErrorAction SilentlyContinue
```

Thay email mẫu bằng email thuộc nhóm trước khi chạy. Lệnh từ chối email đã tồn tại, không nâng quyền hoặc đổi mật khẩu tài khoản cũ. Đăng nhập BQL, các xưởng tự đăng ký rồi được duyệt hồ sơ theo Q22.

Sau phát hành: kiểm tra `/api/health`, login/logout/CSRF, ảnh pending/ảnh công khai, trang chi tiết tải trực tiếp, đủ ba vai trò, chốt/giao nhận và QR trên điện thoại mạng ngoài. Tái tạo app giữ DB/ảnh; ghi commit, migration, tên miền và backup vào nhật ký vận hành. Kết quả public chỉ được đánh dấu khi kiểm tra trên URL thật.

## QR, ảnh và bản đồ

QR chứa `PUBLIC_BASE_URL/truy-xuat/:publicCode`. Mã lô ổn định; đổi domain không thay URL đã in trên QR cũ, cần giữ redirect tên miền cũ hoặc phát lại QR. QR công khai không chứa buyer/giá; hồ sơ nguồn được giữ theo thời điểm tạo lô.

Ảnh master/thumbnail nằm trong volume media, metadata/quyền trong DB. Không phục vụ cả thư mục ảnh như static công khai. Ảnh upload/pending/RFQ có quyền riêng; ảnh đã công bố giữ công khai cho lịch sử. Chưa dọn tự động ảnh upload bỏ dở, cần theo dõi dung lượng.

Leaflet dùng tile.openstreetmap.org với attribution, không tải hàng loạt; tuân theo [OSMF tile policy](https://operations.osmfoundation.org/policies/tiles/). Nếu nền bản đồ lỗi, UI báo và vẫn có pins/danh sách xưởng. Public nhiều tải cần chọn nguồn tile có khả năng đáp ứng; bản đầu chưa hỗ trợ nhiều app instance/object storage.

## Sao lưu cả DB và ảnh

Thực hiện trong cửa sổ bảo trì để DB/file cùng một thời điểm. Tạo thư mục `.data/backups/<mốc>` trên máy chủ, giới hạn người đọc; giữ secrets riêng. Ví dụ dưới dùng `.data/backups/current`, chỉ dùng thư mục trống mới tạo hoặc đổi tên theo thời điểm, không ghi đè backup cũ.

```powershell
New-Item -ItemType Directory -Path .data/backups/current -Force
docker compose --env-file ops/.env.production -f ops/compose.production.yaml stop app
docker compose --env-file ops/.env.production -f ops/compose.production.yaml exec -T db pg_dump -U vcraft_owner -d vcraft -Fc --no-owner --no-acl -f /tmp/vcraft.dump
$dbContainer = docker compose --env-file ops/.env.production -f ops/compose.production.yaml ps -q db
docker cp "${dbContainer}:/tmp/vcraft.dump" .data/backups/current/vcraft.dump
$backupPath = (Resolve-Path .data/backups/current).Path
docker compose --env-file ops/.env.production -f ops/compose.production.yaml run --rm --no-deps -v "${backupPath}:/backup" --entrypoint tar app -C /app/media -czf /backup/media.tar.gz .
docker compose --env-file ops/.env.production -f ops/compose.production.yaml start app
```

Kiểm tra exit code sau từng lệnh; nếu dump/ảnh lỗi, giữ bản cũ và xử lý trước khi ghi nhận backup thành công. App đã dừng không nhận giao dịch ghi; Caddy có thể trả 502 trong cửa sổ này. Thư mục host bind cần cho user node ghi (trên Linux cấp quyền cho UID 1000 tại đúng thư mục backup). Tạo checksum, ghi commit/migration/giờ backup và chuyển bản sao mã hóa ra ngoài máy chủ. [SQL dump PostgreSQL](https://www.postgresql.org/docs/17/backup-dump.html) không bao gồm file ảnh.

## Khôi phục vào nơi riêng

Không ghi đè nơi đang chạy để thử restore. Dùng project Compose mới, volume mới và port/domain nội bộ riêng. Giữ app đích dừng; tạo roles bằng init script rồi DB trống đích. Copy dump vào container DB đích, dùng `pg_restore --no-owner --no-acl -U vcraft_owner -d <database-đích> /tmp/vcraft.dump`; không thêm `--clean` vào database đang dùng. Cấp lại quyền DML/schema cho vcraft_app nếu restore đã tạo lại schema hoặc default privileges.

Giải nén media.tar.gz vào volume media đích bằng container helper cùng mount, bảo đảm owner node có quyền đọc/ghi. Cấu hình DB/base URL/secret cho môi trường khôi phục, mở app đích rồi kiểm tra hồ sơ, đơn, file ảnh và QR. Không trỏ QR của bản thử sang môi trường đang phục vụ người dùng. Chỉ ghi restore thành công khi đọc được cả DB và ảnh.

Đổi lại image app không tự hạ schema. Migration sau cần tương thích với bản trước hoặc có kế hoạch restore đã thử. [Docker volumes](https://docs.docker.com/engine/storage/volumes/) tồn tại độc lập với container nhưng không thay backup khi mất máy chủ; không dùng `down -v` để vận hành thường ngày.

## Q29 — Dự toán để chọn trước public

Chưa chọn hoặc mua phương án nào. Đây là bảng tham khảo từ lần trao đổi thiết kế; phải kiểm tra giá/thuế/khu vực trước khi đặt dịch vụ, không phải cam kết chi phí hay sức tải.

| DigitalOcean Basic Regular CPU | RAM / vCPU / SSD   | USD/tháng | Thêm backup tuần +20%, trước thuế | Nếu VAT Việt Nam 10% áp dụng |
| ------------------------------ | ------------------ | --------- | --------------------------------- | ---------------------------- |
| A                              | 2 GiB / 1 / 50 GiB | 12        | 14,40                             | 15,84                        |
| B                              | 4 GiB / 2 / 80 GiB | 24        | 28,80                             | 31,68                        |

Nguồn để kiểm tra lại: [Droplets pricing](https://www.digitalocean.com/pricing/droplets), [weekly backup](https://docs.digitalocean.com/products/backups/details/pricing/), [VAT Việt Nam](https://docs.digitalocean.com/platform/billing/taxes/vnm/). Chưa gồm domain, đổi tiền/phí thanh toán, backup ngoài máy hoặc vượt tài nguyên. VPS còn tồn tại vẫn có thể tính phí kể cả tắt nguồn theo [quy tắc tính phí](https://docs.digitalocean.com/products/droplets/details/pricing/).

Khi nhóm chuẩn bị public mới hỏi/chốt gói, khu vực, ngân sách, domain và cách backup. Không cần mở tài khoản nhà cung cấp để làm local. Phần Q29 không thay kiến trúc H1 đã chọn.
