# Kịch bản demo

Chuẩn bị theo [development](development.md). Mở các phiên trình duyệt riêng hoặc đăng xuất khi đổi vai trò; seed không tạo giao dịch đã chốt, để nhóm tự trình diễn luồng.

1. Công khai: trang đầu → sản phẩm → một sản phẩm → lô/nhật ký/QR. Mở bản đồ, bấm ghim và xem trạng thái đón khách. Xưởng/vị trí/ảnh/giá demo đều được ghi là minh họa.
2. Xưởng mới: đăng ký ARTISAN, hoàn thiện hồ sơ có phân loại/ảnh; thử đăng sản phẩm trước duyệt để thấy bị chặn. BQL đăng nhập, mở Duyệt hồ sơ, xem ảnh và ghi căn cứ duyệt. Xưởng đăng sản phẩm sau đó.
3. Khách `buyer@vcraft.local`: mở yêu cầu mẫu 3.000 cốc; mỗi xưởng Mộc/Lam chào tối đa 2.000. Chia 2.000/1.000 hoặc 1.500/1.500. Thử tổng thiếu/thừa; backend từ chối nếu vượt báo giá.
4. Giữ trang báo giá của khách, ở phiên Mộc sửa báo giá chưa chốt. Khách chốt bản cũ bị yêu cầu tải lại/xem lại. Chốt bản mới đúng số lượng; tạo một đơn gồm hai phần việc.
5. Mỗi xưởng mở Phần việc, bắt đầu sản xuất; tạo lô đúng sản phẩm và allocation, số lượng lô cộng đúng phần được giao. Thêm mốc nhào đất/tạo hình/nung/thành phẩm có ảnh; QR mỗi lô riêng.
6. Thử bàn giao khi chưa đủ lô/nhật ký: bị chặn. Khi đủ, xưởng báo bàn giao. Khách xác nhận nhận đủ phần Mộc; đơn vẫn Đang sản xuất trong lúc Lam chưa được nhận.
7. BQL tạm dừng riêng phần Lam với lý do, ghi yêu cầu giải trình; xưởng thêm giải trình. BQL gỡ dừng; Lam bàn giao và khách nhận → Đã nhận đủ. Không được hủy phần đã nhận.
8. Tạo RFQ khác cho nhánh hủy. Một bên đề nghị hủy nguyên phần chưa nhận, BQL mở giao dịch từ hàng chờ, xem lịch sử, ghi lý do duyệt. Nếu có phần đã nhận thì kết quả Kết thúc có phần hủy, hiện đúng số lượng; thuê tiếp phải tạo RFQ mới.
9. Xưởng sửa nhật ký: nội dung công bố ngay, không cần duyệt. BQL Kiểm tra lô/sản phẩm → ghi kết quả/ghi chú; đối chiếu lịch sử. BQL đăng/sửa tin cộng đồng.

TV1 giải thích giao diện/fetch/routing/bản đồ; TV2 giải thích phiên, duyệt, upload/resize và Prisma; TV3 giải thích state machine, phiên bản/transaction và QR. Mỗi người cần tự chạy và giải thích được phần mình.

Các kiểm thử ở [verification](../quality/verification.md) bổ sung nhánh xấu và tranh chấp khó trình diễn bằng tay. Public/QR qua mạng ngoài vẫn chờ Q29; chưa dùng dữ liệu minh họa làm chứng nhận nguồn gốc thực tế.
