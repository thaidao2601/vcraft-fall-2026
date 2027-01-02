# Bàn giao frontend vCraft · Tuần 1

**Hoàn thành FE-W1-01, FE-W1-02 và FE-W1-03 trên máy local.** Nhánh `frontend` được tạo từ `main` tại `9830a4e`. Phạm vi theo [phiếu giao tuần 1](docs/planning/week-1.md#fe). FE dùng API Express, contract và hai migration có sẵn.

## Kết quả theo nhiệm vụ

| Mã việc  | Đã làm                                                                                                                                        | Kết quả kiểm tra                                                                                                                                                                                   | Ảnh tiêu biểu                                                                                |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| FE-W1-01 | Chỉnh đầu trang, chân trang và menu theo vai trò. Thêm liên kết bỏ qua menu, đánh dấu trang hiện tại và viền khi dùng bàn phím.               | Tab và Enter mở đúng trang. Escape đóng menu và đưa tiêu điểm về nút mở. Không tràn ngang ở 18 chiều rộng từ 320 đến 1.440 px.                                                                     | `trang-chu-desktop.png`, `menu-mobile.png`, `menu-admin-mobile.png`                          |
| FE-W1-02 | Dùng schema đăng ký, đăng nhập chung với API. Báo lỗi cạnh trường, đưa tiêu điểm về trường sai đầu tiên và khóa form khi gửi.                 | Đăng ký mới cả hai vai trò, tải lại vẫn đúng tài khoản. Đăng xuất mất quyền vào trang riêng. Đăng nhập lại thành công. Đã thử trường thiếu, email sai, mật khẩu ngắn, trùng email và sai mật khẩu. | `dang-nhap-desktop.png`, `dang-ky-mobile.png`, `dang-ky-loi.png`                             |
| FE-W1-03 | Kiểm tra hồ sơ, chuyên môn và ảnh trước khi gửi. Phân biệt ảnh mới với ảnh đã lưu. Có trạng thái trống, đang đọc, đang gửi, lỗi và chờ duyệt. | Chọn hai ảnh, thay đổi liên tiếp rồi gửi. API trả 201 cho cả upload và hồ sơ. Sau khi tải lại, hai ảnh thu nhỏ khớp đúng ID và thứ tự ở lần chọn cuối.                                             | `truoc-khi-gui-mobile.png`, `sau-khi-luu-mobile.png`, `cho-duyet.png`, `loi-api-desktop.png` |

Playwright chụp 30 ảnh trên Chrome ở hai kích thước 1440 × 960 và 390 × 844, gồm cả ảnh toàn trang. Mở thư mục `output/playwright/fe-week1/` hoặc tệp `output/playwright/fe-week1.zip` trên máy chạy thử. Ảnh bàn giao nằm ngoài Git.

## Điều hướng đã kiểm tra

Đã mở `/`, `/dang-nhap` và `/khong-gian` trên màn hình rộng và hẹp. Vai trò lấy từ `actor` do API trả về. Khi mở `/khong-gian`, người dùng được chuyển đến trang đầu của menu tương ứng.

| Người dùng     | Trang đích            | Đã thử thêm                                                 |
| -------------- | --------------------- | ----------------------------------------------------------- |
| Khách vãng lai | `/dang-nhap`          | Mở menu, vào sản phẩm, chuyển sang đăng ký                  |
| Khách hàng     | `/khong-gian/yeu-cau` | Vào đơn hàng và thử mở hồ sơ xưởng bằng đường dẫn trực tiếp |
| Nghệ nhân      | `/khong-gian/ho-so`   | Mở sản phẩm, gửi hồ sơ có ảnh và tải lại                    |
| Ban quản lý    | `/khong-gian/duyet`   | Thấy hồ sơ vừa gửi và mở mục kiểm tra sản phẩm              |

Mã liên quan gồm [định tuyến](apps/web/src/main.tsx), [menu](apps/web/src/ui/Layout.tsx), [giao diện](apps/web/src/styles.css) và [xác thực](apps/web/src/features/identity/Auth.tsx).

## Demo tài khoản mới và hồ sơ

1. Khởi động theo [hướng dẫn local](docs/guides/development.md). Mở [đăng ký](http://localhost:5173/dang-nhap?dang-ky=1). Chọn **Khách hàng**, nhập họ tên, email chưa dùng và mật khẩu 10–128 ký tự. Tạo tài khoản, tải lại trang và kiểm tra tên ở **Yêu cầu của tôi**.
2. Đăng xuất, mở lại `/khong-gian` và đăng nhập lại. Đăng xuất lần nữa, đăng ký **Đại diện xưởng** bằng email khác.
3. Điền tên xưởng, người đại diện, câu chuyện từ 20 ký tự, địa chỉ, tọa độ, số liên hệ và ít nhất một chuyên môn. Chọn hai ảnh, chọn lại cặp khác rồi kiểm tra tên tệp trong **Ảnh mới chọn**. Chứng nhận là tùy chọn.
4. Chọn **Gửi BQL xét duyệt**. Kiểm tra trạng thái **Chờ duyệt**, tải lại và đối chiếu **Ảnh đã lưu**. Có thể bỏ chọn **Giữ ảnh** hoặc bỏ lựa chọn mới. Hồ sơ cần ít nhất một ảnh xưởng.
5. Đăng xuất rồi đăng nhập lại bằng tài khoản xưởng. Thử tiếp với khách hàng và Ban quản lý theo [tài khoản demo](README.md). Với cả hai ảnh riêng của hồ sơ chờ duyệt, chủ xưởng và Ban quản lý đọc được cả `master` và `thumb` (200). Khách vãng lai và khách hàng khác nhận 404.

## Lỗi và phản hồi

| Tình huống                         | Người dùng nhìn thấy                                                  | Cách kiểm tra                                                    |
| ---------------------------------- | --------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Thiếu thông tin hoặc sai định dạng | Hướng dẫn ngay tại trường, ví dụ “Nhập mật khẩu từ 10 đến 128 ký tự.” | Trình duyệt kiểm tra trước khi gửi                               |
| 409 `CONFLICT` khi đăng ký         | “Email đã được đăng ký. Hãy đăng nhập hoặc dùng email khác.”          | API thật, đăng ký lại cùng email                                 |
| 401 `LOGIN_FAILED`                 | “Email hoặc mật khẩu chưa đúng.”                                      | API thật, nhập sai mật khẩu                                      |
| 422 `INVALID_INPUT`                | Hướng dẫn tiếng Việt theo trường trong `error.fields`                 | Mô phỏng phản hồi tại trình duyệt                                |
| 403 `CSRF_INVALID`                 | “Phiên thao tác đã thay đổi. Hãy tải lại trang.”                      | Mô phỏng phản hồi tại trình duyệt                                |
| 413 `UPLOAD_LIMIT`                 | Lỗi tải ảnh ngay ở nhóm ảnh và giới hạn từ API                        | Thử 9 ảnh và tệp trên 5 MiB tại FE, mô phỏng thêm phản hồi 413   |
| 415 `IMAGE_FORMAT`                 | “Không thể tải ảnh lên. Chỉ nhận ảnh JPEG, PNG hoặc WebP.”            | API thật, tệp GIF mang đuôi PNG                                  |
| 404 `NOT_FOUND` khi tải ảnh đã lưu | “Không tải được ảnh. Hãy tải lại trang.”                              | Đổi tài khoản để kiểm tra quyền thật, mô phỏng ảnh lỗi trên form |

Khi API từ chối, form giữ nội dung để sửa và không báo thành công. Đã kiểm tra thêm việc bỏ ảnh mới, tệp văn bản, ảnh hỏng và bỏ giữ toàn bộ ảnh bắt buộc.

## Dùng lại phần chọn ảnh

[ImageFields](apps/web/src/ui/fields.tsx) được xuất qua [forms.tsx](apps/web/src/ui/forms.tsx). Đặt bên trong `ActionForm` và dùng cùng `name` khi gọi [collectImages](apps/web/src/http.ts). Ví dụ cho hai nhóm trong [hồ sơ xưởng](apps/web/src/features/workshops/ManageWorkshops.tsx) như sau.

```tsx
<ImageFields label="Ảnh xưởng" existing={p?.photoIds} />
<ImageFields name="certificates" label="Chứng nhận (nếu có)" existing={p?.certificateIds} />
```

Trong `onSave(form)`, lấy `photoIds` bằng `await collectImages(form, 'photos')` và `certificateIds` bằng `await collectImages(form, 'certificates')`. Hàm giữ ID được chọn, gửi tệp mới qua trường multipart `images` của `POST /api/media` rồi ghép các ID theo thứ tự. Chỉ gửi dữ liệu nghiệp vụ khi đã nhận đủ ID. Khi đổi bản ghi, đặt `key` của `ActionForm` theo ID và phiên bản. Dùng `reset` cho form tạo mới cần xóa lựa chọn sau khi lưu thành công.

Mỗi nhóm tối đa 8 ảnh tính cả ảnh giữ lại. Tệp mới phải là JPEG, PNG hoặc WebP, tối đa 5 MiB và 40 triệu điểm ảnh mỗi tệp. Ảnh xem trước được đọc tại trình duyệt. Máy chủ kiểm tra nội dung tệp và quyền đọc ảnh.

## Môi trường và kiểm tra

- Node.js 24, React/Vite, Express và PostgreSQL 17. Luồng đăng ký mới dùng DB và thư mục ảnh riêng để giữ nguyên dữ liệu demo. Đã khởi động Docker Compose và kiểm tra lại các tài khoản mẫu trên DB của dự án.
- `npm run db:test:prepare` hoàn tất trên `vcraft_test` trong Docker. `npm run check` đạt định dạng, tài liệu, kiến trúc, TypeScript, **18/18 kiểm thử** và build.
- [5 kiểm thử frontend](apps/web/tests/http.test.ts) chạy cùng `npm test`. Chạy riêng từ thư mục gốc bằng `node --import tsx --test apps/web/tests/http.test.ts`.
- Đã mở bản build do Express phục vụ tại cổng 3001 và xác nhận ảnh xem trước hoạt động với chính sách tải ảnh của máy chủ.

Không còn lỗi chặn FE tuần 1 trên máy này. Cảnh báo từ adapter PostgreSQL và chú thích của Zod khi build vẫn có như ở [lần kiểm chứng bộ khung](docs/quality/verification.md). Kiểm tra mobile dùng khung nhìn Chrome. Việc xác nhận trên máy các thành viên khác và nghiệm thu chung của nhóm vẫn do từng thành viên thực hiện.
