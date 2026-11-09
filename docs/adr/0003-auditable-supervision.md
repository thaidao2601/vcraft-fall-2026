# BQL giám sát có lưu vết thay vì sửa hộ cam kết giao dịch

Khách hàng lựa chọn xưởng và các bên thực hiện đơn mà không chờ BQL duyệt thường lệ, nhưng BQL được xem báo giá, phân bổ, giá trị đơn, tiến độ và lịch sử thao tác. Để hỗ trợ phát hiện bất thường và bảo vệ các bên, BQL được đánh dấu, yêu cầu giải trình và tạm dừng giao dịch có lý do hiển thị cho khách cùng xưởng; BQL không sửa hộ giá hoặc số lượng đã chốt. Cách này giữ quyền lựa chọn của người mua đồng thời tạo khả năng kiểm tra và can thiệp; lịch sử trên nền tảng không thay cho xác minh thực tế hàng hóa hoặc thanh toán ngoài hệ thống.

BQL được chọn dừng riêng một phần phân bổ hoặc toàn bộ đơn, để phần của xưởng không liên quan vẫn có thể tiếp tục nếu toàn đơn không bị dừng. Chỉ hồ sơ xưởng ban đầu và các thay đổi hồ sơ phải duyệt trước; sản phẩm và nhật ký do xưởng tự đăng/sửa, BQL chủ động kiểm tra định kỳ thay vì duyệt từng mốc nhật ký.
