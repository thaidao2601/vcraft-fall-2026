# Kế hoạch xây dựng vCraft

Nguồn yêu cầu: [assignment.md](assignment.md) và các lựa chọn của người dùng. Kiến trúc, nghiệp vụ và phân công Q1–Q28 đã chốt. Mã nguồn đã được dựng; kết quả kiểm tra ghi ở tài liệu kiểm chứng. Q29 về hạ tầng còn để chọn trước public.

## Yêu cầu đã được xác định từ đề bài

- Đồ án nhóm 3 sinh viên, tự chọn công nghệ và một làng nghề truyền thống; trình diễn trực tiếp trong buổi vấn đáp.
- Triển lãm số lấy xưởng, câu chuyện làm nghề và hình ảnh sản phẩm làm trọng tâm.
- Ba vai trò: Nghệ nhân, Khách hàng và Quản trị viên đại diện Ban quản lý.
- Nghệ nhân quản lý hồ sơ xưởng, lịch sử gia đình, hình ảnh và chứng nhận chất lượng; đăng sản phẩm, nhật ký sản xuất và báo giá.
- Khách hàng xem danh mục theo xưởng hoặc phân loại; xem bản đồ và tình trạng mở cửa tham quan/trải nghiệm; tạo yêu cầu báo giá mua sỉ.
- Đề gốc yêu cầu BQL kiểm duyệt/cấp quyền nghệ nhân; Q22 cụ thể hóa bằng xưởng tự đăng ký, BQL duyệt hồ sơ để cấp quyền hoạt động; quản lý tin tức cộng đồng; hệ thống hỗ trợ phân bổ đơn hàng lớn cho nhiều xưởng.
- Mỗi lô sản xuất có các mốc thời gian và ảnh minh chứng, có mã QR dẫn tới trang kể lại quá trình sản xuất. Các sản phẩm cùng lô dùng chung QR.
- Luồng bắt buộc: Draft Request → Sent to Artisans → Artisans Bidding → Buyer Accepted → In Production → Delivered.
- Chuyển trạng thái cần có kiểm soát đồng thời và khóa/cập nhật dữ liệu phù hợp, tránh chấp nhận hoặc phân bổ trùng.
- Bản đồ tương tác sử dụng Google Maps hoặc thư viện bản đồ như Leaflet; ghim theo tọa độ xưởng, bấm ghim có thông tin tóm tắt.
- Upload nhiều ảnh và tối ưu/đổi kích thước ở backend.

## Các tiêu chí kỹ thuật cần được thể hiện trong bản chạy được

- Luồng chức năng thực tế cho cả ba vai trò và dữ liệu lưu trong cơ sở dữ liệu.
- Giao diện responsive, dễ sử dụng, giàu hình ảnh và có bản sắc làng nghề.
- Tải/cập nhật từng phần bằng fetch hoặc AJAX, trao đổi JSON với backend, cập nhật giao diện không tải lại toàn trang.
- Tách mã hiển thị và xử lý nghiệp vụ, tổ chức mã rõ ràng.
- Kiểm tra dữ liệu nhập; xác thực, quản lý phiên, phân quyền và bảo vệ dữ liệu xác thực.
- Định tuyến URL cho các trang và thao tác.
- Truy cập cơ sở dữ liệu theo lập trình hướng đối tượng, hạn chế phụ thuộc trực tiếp vào hệ quản trị cơ sở dữ liệu.

## Các quyết định đã chốt

- Stack: React + Vite cho frontend, Express cho backend, TypeScript cho cả hai, Prisma và PostgreSQL cho dữ liệu. Xem [ADR 0002](../adr/0002-typescript-postgresql.md).
- Kiến trúc B + A trong từng module + H1: một backend, bảy module; từng module Controller → Business → Data; một PostgreSQL. Express phục vụ React build cùng origin khi public. FE/BE làm song song qua contract chung. Xem [ADR 0005](../adr/0005-modular-monolith-same-origin.md).
- Q19: TV1 chủ trì FE; TV2 chủ trì BE identity/workshops/catalog/community/media; TV3 chủ trì BE quotations/traceability. TV2/TV3 hỗ trợ form phần mình, không để TV1 làm toàn bộ UI.
- Q20: bốn tuần phát triển, tuần 5 có thể kiểm tra thêm; chưa gán ngày cụ thể hoặc số giờ/người.
- Làng nghề: gốm Bát Tràng.
- Bản đầu phải thực hiện xuyên suốt toàn bộ yêu cầu bắt buộc trên cơ sở dữ liệu, có dữ liệu và tài khoản demo. Giỏ hàng, thanh toán trực tuyến, chat và đặt lịch trải nghiệm nằm ngoài phạm vi bản đầu.
- Khách hàng lựa chọn một hoặc nhiều xưởng và tự chia số lượng dựa trên báo giá. Mỗi phần phân bổ phải có số lượng nguyên dương, không vượt số lượng xưởng chào; tổng bằng số lượng yêu cầu trước khi xác nhận toàn bộ đơn. Các kiểm tra này phải được thực hiện ở backend. Xem [ADR 0001](../adr/0001-buyer-selects-workshops.md).
- Mỗi yêu cầu báo giá chỉ gồm một mặt hàng với cùng quy cách; nhu cầu có nhiều mặt hàng phải tách thành các yêu cầu riêng. Mặt hàng được mô tả theo nhu cầu khách, không bắt buộc là một sản phẩm có sẵn của một xưởng.
- Khách được sửa tự do khi yêu cầu còn là bản nháp. Sau khi gửi tới xưởng, nội dung yêu cầu giữ cố định để các xưởng chào trên cùng điều kiện; muốn đổi nội dung phải hủy yêu cầu cũ và tạo yêu cầu mới.
- Q23–Q25: gửi đúng xưởng đã duyệt/chuyên môn phù hợp và kiểm tra lại khi chốt; xưởng chỉ xem báo giá mình, buyer sở hữu và BQL xem toàn bộ. Chỉ có hạn giao, không hạn nhận báo giá riêng. Một đơn giá VND, một báo giá hiện hành/xưởng/yêu cầu, được sửa/rút trước chốt có lịch sử.
- Khả năng đáp ứng được giới hạn theo từng báo giá, không tự kiểm soát công suất dùng chung giữa nhiều đơn. Xưởng chủ động cân đối khối lượng công việc và được điều chỉnh báo giá chưa được khách chấp nhận. Ví dụ sau khi khách A nhận báo giá 2.000 cốc, xưởng có thể giảm số lượng chào cho khách B từ 2.000 xuống 1.000 nếu báo giá dành cho B vẫn chưa được chấp nhận. Xem [ADR 0004](../adr/0004-per-bid-quantity-and-revisions.md).
- Báo giá đã chấp nhận không được sửa trực tiếp. Sửa báo giá chưa chấp nhận giữ lịch sử; dữ liệu đã đổi khi khách giữ bản cũ thì khách xem lại trước chốt, không tự nhận mức mới thay khách.
- Ban quản lý duyệt tài khoản/hồ sơ xưởng và quản lý tin cộng đồng; không lập phương án chia đơn hay duyệt thường lệ từng giao dịch thay khách hàng.
- Ban quản lý xem toàn bộ báo giá, phân bổ, giá trị đơn, tiến độ và lịch sử thay đổi có người thực hiện, thời điểm, lý do. Được đánh dấu bất thường, yêu cầu giải trình và tạm dừng giao dịch kèm lý do; không sửa hộ giá hoặc số lượng đã chốt. Khách và xưởng đều thấy việc can thiệp. Xem [ADR 0003](../adr/0003-auditable-supervision.md).
- BQL được chọn tạm dừng riêng phần phân bổ của một xưởng hoặc toàn bộ đơn; các phần không bị dừng vẫn tiếp tục. Yêu cầu chưa chốt chưa có phân bổ thì áp dụng tạm dừng trên yêu cầu.
- Bên muốn hủy gửi yêu cầu cho Ban quản lý xem xét; yêu cầu hủy chưa đồng nghĩa với giao dịch đã bị hủy. Nếu cần thuê xưởng tiếp hoặc thay thế, khách tự tạo yêu cầu báo giá mới, không tự phân bổ lại trong đơn đã chốt.
- Q28: BQL có thể duyệt hủy nguyên phần buyer chưa xác nhận nhận hàng, kể cả đã bắt đầu/báo bàn giao sau khi xem giải trình. Không hủy phần đã nhận hoặc hủy lẻ số chiếc trong một allocation; kết thúc có phần hủy phải hiện đúng số đã nhận/đã hủy.
- Theo dõi trạng thái riêng từng phần phân bổ: xưởng xác nhận bắt đầu làm và báo bàn giao; khách xác nhận nhận hàng. Đơn tổng chuyển sang In Production khi có xưởng bắt đầu và chỉ thành Delivered khi khách xác nhận nhận đủ từ tất cả xưởng.
- Bản đầu mỗi xưởng có một tài khoản đại diện; mỗi tài khoản nghệ nhân đại diện một xưởng, chưa có nhiều nhân viên trong xưởng.
- Mỗi lô thuộc một xưởng và một sản phẩm; một phần phân bổ có thể được hoàn thành bằng nhiều lô. Các xưởng cùng thực hiện một đơn vẫn dùng lô và QR riêng theo nguồn gốc từng xưởng.
- Q26–Q27: một lô gắn tối đa một allocation hoặc không gắn đơn; mỗi allocation bàn giao/nhận đủ một lần, cần liên kết đúng đủ số lượng lô và có nhật ký/ảnh trước bàn giao.
- Trang QR công khai câu chuyện xưởng, sản phẩm và nhật ký. Thông tin riêng của khách và giá trị giao dịch chỉ người có quyền được xem.
- BQL chỉ duyệt hồ sơ xưởng ban đầu và những thay đổi trong hồ sơ đó. Sản phẩm và nhật ký do xưởng tự đăng, sửa, không cần duyệt trước; BQL chủ động kiểm tra định kỳ các thông tin này. Lịch sử thay đổi vẫn phục vụ giám sát, không phải hàng chờ duyệt nhật ký.
- Q21: hồ sơ cần duyệt gồm danh tính/đại diện, câu chuyện/ảnh xưởng, địa chỉ/tọa độ/liên hệ, chuyên môn/chứng nhận. Giờ/trạng thái đón khách là thông tin vận hành tự cập nhật.
- Q22: buyer và xưởng tự đăng ký; tài khoản xưởng chờ BQL duyệt hồ sơ để hoạt động, trước đó chỉ hoàn thiện hồ sơ chứ chưa đăng sản phẩm/chào giá. Thay đề xuất cũ BQL tạo tài khoản đại diện.
- Tài liệu kế hoạch phải đủ rõ để nhiều người cùng triển khai, bao quát quá trình phát triển local đến triển khai website công khai.
- Được phép đề xuất hosting trả phí nhỏ nếu cần cho website công khai và QR hoạt động ổn định. Chưa chọn nhà cung cấp hoặc mua dịch vụ.

## Yêu cầu đối với bộ tài liệu triển khai

- Hướng dẫn chuẩn bị môi trường, cấu hình, cơ sở dữ liệu, dữ liệu mẫu và khởi chạy local.
- Thiết kế cấu trúc dự án, mô hình dữ liệu, quy tắc nghiệp vụ và interface để các thành viên phối hợp.
- Chia đầu việc có phụ thuộc, kết quả bàn giao và tiêu chí hoàn thành; thứ tự tích hợp và kiểm tra các luồng bắt buộc.
- Hướng dẫn build và triển khai công khai, bao gồm cấu hình địa chỉ QR, quản lý cấu hình bí mật, migration, lưu ảnh bền vững và kiểm tra sau triển khai.

## Bộ tài liệu và trạng thái

Quyết định nghiệp vụ/phân công được tra ở question-choices; cấu trúc và trách nhiệm module ở modules; đầu việc cụ thể ở work-breakdown. Tên trường/enum/cấu hình kỹ thuật đối chiếu với Prisma schema và shared contracts; bằng chứng chạy được ghi riêng ở docs/quality/verification.md.

- [Thiết kế dự án](../architecture/design.md): cấu trúc, module, interface và các mặc định kỹ thuật.
- [Các lựa chọn kiến trúc](../architecture/alternatives.md): lợi/hại của từng cách tổ chức và triển khai; đã chọn B + H1.
- [Các lựa chọn Q1–Q29](../decisions/question-choices.md): kết luận và điều chỉnh của người dùng; Q29 chưa chọn hạ tầng.
- [Danh mục module và phân lớp](../architecture/modules.md): trách nhiệm từng tầng, chủ trì BE/FE và kết quả cần bàn giao.
- [Phân công TV1–TV3](../planning/work-breakdown.md): ID đầu việc, tuần, phụ thuộc, người chủ trì và tiêu chí xong.
- [Mô hình dữ liệu](../architecture/data-model.md): quan hệ, trạng thái và ràng buộc cần giữ.
- [Kế hoạch triển khai](../planning/roadmap.md): thứ tự, chia việc cho 3 người, tiêu chí hoàn thành và đối chiếu đề bài.
- [Từ local đến website công khai](../guides/deployment.md): môi trường, lưu dữ liệu, QR, sao lưu và kiểm tra sau triển khai.

Đã dùng mã TV1/TV2/TV3 theo phân công người dùng đồng ý. Chưa có tên thật/ngày cụ thể/số giờ, không tự gán. Q29 có thể hoãn sau local, chọn trước public; không chặn phát triển local. Chưa chọn/mua dịch vụ hoặc deploy.

### Giới hạn đã biết của kiểm tra theo từng báo giá

Nếu hai khách chấp nhận hai báo giá còn hiệu lực trước khi xưởng kịp giảm số lượng chào, cả hai cam kết có thể được hình thành. Bản đầu không dùng công suất chung để tự động chặn tình huống này; xưởng phải chủ động cập nhật các báo giá chưa được chấp nhận và chịu trách nhiệm với các cam kết đã chốt.

## Trình tự thống nhất

1. Đọc thông tin có sẵn; hỏi và ghi nhận các quyết định còn thiếu theo từng vòng.
2. Xác nhận cách hiểu chung về phạm vi và quy tắc nghiệp vụ.
3. Đề xuất cấu trúc dự án, mô hình dữ liệu, interface của các module và thứ tự triển khai.
4. Khi thiết kế được thống nhất, dựng bộ khung chạy được và kiểm tra các yêu cầu bắt buộc.

Người dùng đã yêu cầu tiếp tục dựng codebase. Phần local đã triển khai; public chờ Q29. Không mua hoặc triển khai lên dịch vụ bên ngoài khi chưa chọn hạ tầng.
