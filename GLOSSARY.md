# vCraft

Các khái niệm nghiệp vụ của nền tảng triển lãm số và điều phối đơn hàng cho làng gốm Bát Tràng. Các định nghĩa được xác định từ đề bài và các quyết định đã thống nhất; quy tắc chưa thống nhất được giữ trong tài liệu kế hoạch.

## Language

**Ban quản lý (Village Administration)**:
Tổ chức quản lý làng nghề, xác minh các hộ gia đình/nghệ nhân, cung cấp thông tin cộng đồng và giám sát giao dịch giữa khách hàng với các xưởng.

**Xưởng (Workshop)**:
Cơ sở làm nghề của hộ gia đình/nghệ nhân, có câu chuyện, địa điểm sản xuất và các sản phẩm được trưng bày.

**Hồ sơ xưởng (Workshop Profile)**:
Thông tin giới thiệu và xác minh xưởng được Ban quản lý duyệt khi công bố lần đầu và khi thay đổi; khác với sản phẩm và nhật ký mà xưởng tự quản lý.

**Nghệ nhân (Artisan)**:
Người đại diện xưởng để giới thiệu nghề, đăng sản phẩm, ghi nhật ký sản xuất và phản hồi yêu cầu báo giá.

**Khách hàng (Buyer)**:
Người xem triển lãm, tìm hiểu hoặc tham quan xưởng, có thể yêu cầu báo giá mua sỉ và lựa chọn xưởng theo báo giá cùng khả năng đáp ứng.

**Sản phẩm (Product)**:
Mặt hàng được xưởng giới thiệu, có hình ảnh, thông tin và giá bán. Một sản phẩm có thể được làm trong nhiều lô sản xuất.
_Avoid_: Dùng Product để chỉ một lô sản xuất.

**Lô sản xuất (Production Batch)**:
Nhóm các món hàng thuộc cùng một sản phẩm của một xưởng, được theo dõi chung một quá trình sản xuất và cùng dùng mã QR truy xuất của lô.
_Avoid_: Dùng Batch và Product thay thế cho nhau.

**Mốc sản xuất (Production Milestone)**:
Một sự kiện có thời gian và hình ảnh minh chứng trong quá trình làm ra lô sản xuất.

**Yêu cầu báo giá (Quote Request)**:
Nhu cầu mua sỉ một mặt hàng với cùng quy cách của khách hàng, được gửi tới các xưởng phù hợp để nhận báo giá về giá tiền và thời gian hoàn thành.
_Avoid_: Dùng đơn hàng để chỉ một yêu cầu chưa được chấp nhận.

**Báo giá (Bid)**:
Đề xuất của xưởng cho một yêu cầu báo giá, nêu giá, thời gian hoàn thành và số lượng chào; xưởng được điều chỉnh khi báo giá chưa được khách chấp nhận.
_Avoid_: Dùng Bid và Quote Request thay thế cho nhau.

**Phiên bản báo giá (Bid Revision)**:
Bản giá, số lượng chào và ngày giao của một lần xưởng gửi/sửa báo giá. Mỗi lần sửa tạo phiên bản mới; phân bổ đã chốt tham chiếu đúng phiên bản khách chấp nhận, không theo bản sửa sau.
_Avoid_: Ghi đè báo giá đã chốt hoặc tự đổi sang phiên bản mới thay khách.

**Lời mời báo giá (Quote Invitation)**:
Dấu ghi nhận một xưởng đã duyệt, đúng chuyên môn được nhận yêu cầu tại lúc gửi. Lời mời cho quyền đọc/chào nhưng không thay bước kiểm tra lại điều kiện xưởng khi khách chốt.

**Số lượng chào (Offered Quantity)**:
Số lượng tối đa một xưởng đề nghị nhận trong một báo giá, chưa phải số lượng đã được khách phân bổ.
_Avoid_: Gọi số lượng chào là công suất chung của xưởng hoặc số lượng đã phân bổ.

**Phân bổ (Allocation)**:
Phần số lượng khách hàng chọn giao cho một xưởng thực hiện dựa trên báo giá của xưởng đó trong một yêu cầu báo giá.
_Avoid_: Dùng Allocation để chỉ toàn bộ đơn có nhiều xưởng.

**Đơn hàng (Order)**:
Nhu cầu mua sỉ đã được khách hàng xác nhận đủ các phần phân bổ cho một hoặc nhiều xưởng.
_Avoid_: Dùng Order để chỉ yêu cầu báo giá chưa được chấp nhận hoặc một phần phân bổ riêng lẻ.

**Bàn giao (Handover)**:
Việc xưởng thông báo đã giao phần hàng mình thực hiện cho khách; khách vẫn cần xác nhận đã nhận hàng.
_Avoid_: Coi thông báo bàn giao của xưởng là xác nhận nhận hàng của khách.

**Yêu cầu hủy (Cancellation Request)**:
Đề nghị của một bên tham gia giao dịch gửi Ban quản lý xem xét việc hủy; việc gửi đề nghị chưa đồng nghĩa với giao dịch đã bị hủy.
_Avoid_: Dùng Cancellation Request để chỉ kết quả đã hủy.

**Tạm dừng (Hold)**:
Việc Ban quản lý tạm khóa các bước xử lý của một yêu cầu báo giá, toàn đơn hoặc một phần phân bổ để kiểm tra; phần phân bổ khác không bị dừng riêng vẫn có thể tiếp tục khi toàn đơn không bị dừng.
_Avoid_: Dùng Hold để chỉ việc đã hủy giao dịch.
