# Kế hoạch triển khai và nghiệm thu

Trạng thái: đã chốt phân công TV1–TV3, bốn tuần phát triển và tuần 5 có thể dùng kiểm tra thêm. Đã có bộ khung cùng luồng nghiệp vụ chạy trên PostgreSQL. Bảng tuần dưới đây giữ phân công để ba thành viên tiếp nhận, kiểm tra và hoàn thiện; không đồng nghĩa đã nghiệm thu public.

Đọc [modules.md](../architecture/modules.md) để biết cấu trúc từng module, [work-breakdown.md](work-breakdown.md) để nhận việc cụ thể, [question-choices.md](../decisions/question-choices.md) để tra quyết định.

## Phân công đã chốt — Q19

| Thành viên | Phụ trách chính                                                                           | Hỗ trợ và điểm bàn giao                                                  |
| ---------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| TV1        | FE, điều hướng, trang triển lãm/bản đồ/QR công khai, luồng buyer, responsive              | Khung UI/form/fetch chung, tích hợp FE; kiểm tra form TV2/TV3            |
| TV2        | BE identity, workshops, catalog, community, media; môi trường và điều phối migration      | Form hồ sơ/duyệt, sản phẩm, tin; cấu hình production và hướng dẫn local  |
| TV3        | BE quotations, traceability; transaction, tiến độ, giám sát, Hold/hủy, kiểm thử đồng thời | Form chào giá/lô/nhật ký/giao nhận/thao tác BQL; phối hợp TV1 về tiến độ |

Không tự đổi sang hai FE/một BE khi chưa thống nhất lại. TV2/TV3 hỗ trợ form thuộc phần mình; TV1 không phải một mình làm mọi màn hình. Trong backend, mỗi module có Controller → Business → Data; transaction không do controller ghép từ các thao tác lưu riêng.

## Lịch tương đối — Q20

| Tuần        | TV1                                               | TV2                                                                        | TV3                                                                  | Mốc chung                                                                        |
| ----------- | ------------------------------------------------- | -------------------------------------------------------------------------- | -------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| 1           | Layout, form/fetch, đăng nhập và khung ba vai trò | Khởi chạy, database, phiên/quyền, đăng ký, upload                          | Schema/contract giao dịch và truy xuất, dữ liệu mẫu cần cho phối hợp | FE gọi BE và lưu PostgreSQL thật; cả ba chạy được local                          |
| 2           | Triển lãm, bản đồ, tin; RFQ/so sánh/chia số lượng | Hồ sơ/duyệt, catalog, tin và form quản lý                                  | Gửi RFQ, chào/sửa/rút, chốt nhiều xưởng và test chốt                 | Đi hết yêu cầu → báo giá → Order bằng dữ liệu thật                               |
| 3           | Trang QR và tiến độ; nối các form nghệ nhân/BQL   | Hoàn thiện các màn BQL nền tảng, kiểm tra media/quyền                      | Lô/nhật ký/QR, sản xuất/giao nhận, Hold/hủy/giải trình               | Đủ luồng ba vai trò và các nhánh bổ sung đã chốt                                 |
| 4           | Mobile/bàn phím/lỗi/URL sâu, demo xuyên suốt      | Build/config public, migration, backup/restore, deploy khi đã chọn hạ tầng | Race/regression, sửa lỗi trạng thái và dữ liệu                       | Bản nghiệm thu, README khớp lệnh chạy; public có kết quả thực nếu hạ tầng đã sẵn |
| 5, tùy chọn | Diễn tập và kiểm tra thiết bị                     | Checkout sạch, kiểm tra public/restore                                     | Regression và sửa lỗi còn lại                                        | Dự phòng kiểm tra, không dồn chức năng bắt buộc sang tuần này                    |

Chưa gán ngày hoặc ước lượng giờ vì người dùng chọn lịch theo tuần. Đây là kế hoạch mục tiêu, chưa có số liệu về năng suất hoặc sức tải. Kiểm thử diễn ra từng tuần, không đợi tuần 5.

## FE và BE làm song song

1. Chốt interface cho từng luồng trước khi hai phía làm: dữ liệu vào/ra, lỗi, quyền, trạng thái và ví dụ JSON tại packages/contracts.
2. TV1 dựng màn hình bằng fixture đúng contract trong lúc BE đang làm. Fixture không thay cho backend của bản bàn giao và không được dùng làm fallback khi request thật lỗi.
3. TV2/TV3 trả dữ liệu đúng schema; frontend nối ngay từng phần sẵn, từ phiên → xưởng → sản phẩm → RFQ/báo giá → chốt → tiến độ.
4. Thay contract phải sửa schema/ví dụ và caller liên quan trong cùng đợt tích hợp.
5. TV2 điều phối schema/migration; TV3 sở hữu quy tắc giao dịch và gửi thay đổi để phối hợp. Không reset database của người khác để giải quyết xung đột.

H1 chỉ quy định bản production phục vụ cùng origin; development vẫn có React/Vite và Express chạy song song qua proxy.

## Định nghĩa hoàn thành một đầu việc

- Chức năng đúng quy tắc đã chốt, đúng chủ thể và phạm vi xem dữ liệu.
- Có controller, business, data đúng trách nhiệm; contract, migration, caller, fixture/seed liên quan được cập nhật.
- Kiểm tra hành vi quan trọng qua interface, có hướng dẫn demo ngắn; không chỉ có file hoặc compile.
- Luồng bàn giao dùng PostgreSQL và ảnh thật được tối ưu; không còn trạng thái thành công giả.
- Quyết định chưa chốt được ghi rõ ID Q và người xử lý; không tự lấy mặc định để kết luận xong.

## Ma trận đối chiếu đề bài

| Yêu cầu                                         | Chủ trì kiểm chứng    | Bằng chứng nghiệm thu                                                                                            |
| ----------------------------------------------- | --------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Ba vai trò, xác thực, phiên, phân quyền         | TV2                   | Đăng ký buyer/xưởng chờ duyệt, đăng nhập/logout; không tự cấp quyền, không truy cập xưởng/đơn/ảnh của người khác |
| Hồ sơ và xác minh/cấp quyền hoạt động cho xưởng | TV2                   | Xưởng tự đăng ký; BQL xét hồ sơ ban đầu và thay đổi; bản cũ giữ công khai khi bản mới chờ duyệt                  |
| Danh mục, câu chuyện, phân loại và tin          | TV1 + TV2             | Trang hình ảnh thật, lọc theo xưởng/phân loại, quản lý sản phẩm/tin đúng quyền                                   |
| Nhật ký/lô/QR                                   | TV3 + TV1             | Nhiều mốc có ảnh, QR theo lô; cùng lô chung QR; không lộ buyer/giá giao dịch                                     |
| State machine và chốt nhiều xưởng               | TV3                   | Draft → Sent → Bidding → Buyer Accepted → In Production → Delivered; test đồng thời và đóng băng revision        |
| Bản đồ                                          | TV1 + TV2             | Pins theo hồ sơ đã duyệt, popup và trạng thái đón khách; danh sách thay thế khi nền bản đồ lỗi                   |
| Upload nhiều ảnh/tối ưu backend                 | TV2                   | Có master/thumbnail, giới hạn tài nguyên, file sai/quá lớn/ảnh riêng được xử lý đúng                             |
| Responsive, bản sắc, logic dễ dùng              | TV1                   | Mobile/desktop, bàn phím/label, loading/empty/error, giao diện gốm Bát Tràng nhất quán                           |
| Fetch/AJAX, JSON và URL routing                 | TV1 + TV2             | Lọc/đổi trạng thái không reload; URL chi tiết/QR tải trực tiếp cả production                                     |
| Tổ chức mã và CSDL hướng đối tượng              | TV2 + TV3             | Module phân lớp; quy tắc trong business, Prisma trong data; không query database từ React                        |
| Nhập liệu và lỗi nghiệp vụ                      | Cả ba                 | Form chỉ rõ lỗi; server chặn payload sai, số lượng sai và phiên bản cũ                                           |
| Giám sát/Hold/hủy/kiểm tra định kỳ              | TV3, TV2 hỗ trợ hồ sơ | Dừng riêng hoặc cả đơn; yêu cầu hủy do BQL xét; lịch sử và giải trình; không duyệt nhật ký                       |

## Những kiểm tra không bỏ qua

- Chọn quá số lượng, tổng thiếu/thừa, chọn trùng, báo giá sai yêu cầu hoặc revision cũ; rollback không để đơn/phân bổ dở dang.
- Hai lần chốt; sửa/rút đối đầu với chốt; Hold đối đầu với chuyển bước; hủy đối đầu với xác nhận nhận hàng. Kết quả tương ứng một thứ tự hợp lệ.
- Đổi ID/role, thiếu CSRF, phiên sau logout; ảnh hồ sơ pending không lộ qua trang, JSON hoặc URL file.
- Tổng số lượng lô đúng phần việc trước bàn giao; một lô không bị dùng cho nhiều phần; một phần nhận đủ một lần.
- A nhận xong/B đang làm chưa Delivered; hủy phần chưa nhận giữ phần đã nhận và hiển thị số lượng chính xác.
- Journal sửa ngay không cần duyệt nhưng truy được lịch sử; BQL không sửa hộ cam kết đã chốt.
- Upload nhiều ảnh lỗi, MIME giả, pixel/file quá lớn; không thoát thư mục hoặc để file dở dang.
- Restart/tái tạo app giữ ảnh/database; backup cả hai và restore riêng; quét QR ngoài mạng local khi public.

## Kịch bản demo

1. Buyer và xưởng tự đăng ký; BQL duyệt hồ sơ hai xưởng minh họa.
2. Công khai câu chuyện/sản phẩm/ảnh/pins và tin cộng đồng.
3. Buyer cần 5.000 cốc, hai xưởng chào; một xưởng sửa trước chốt, buyer xem lại nếu đang giữ bản cũ.
4. Thử chia sai rồi chốt 3.000/2.000; giá/revision đã chốt giữ nguyên.
5. Hai xưởng tạo lô/nhật ký/QR riêng, mở trang truy xuất công khai.
6. A bàn giao, buyer nhận A; B đang làm thì đơn chưa Delivered.
7. BQL dừng riêng B, giải trình, gỡ dừng và tiếp tục; buyer nhận đủ thì Delivered.
8. Trình diễn nhánh hủy trên giao dịch khác, giữ phần đã nhận; kiểm tra lịch sử/kiểm tra định kỳ và mobile.

## Trạng thái bàn giao

Đã dựng và kiểm tra phần local; xem README và tài liệu kiểm chứng để biết lệnh/kết quả thực tế. Q21–Q28 đã được trả lời và đồng bộ. Q29 có thể chờ local xong rồi chọn trước public, không chặn phát triển local; xem phương án/giá trong [deployment.md](../guides/deployment.md). Không mua dịch vụ hoặc coi config là bằng chứng đã deploy.

Lệnh chạy đã được ghi trong README và docs/guides/development.md. Không tự dùng tuần 5 để nới phạm vi hoặc trì hoãn chức năng bắt buộc.
