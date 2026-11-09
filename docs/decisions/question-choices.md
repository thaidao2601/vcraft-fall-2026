# Các lựa chọn và kết quả Q1–Q29

Tài liệu tra cứu các quyết định trong cuộc trao đổi thiết kế vCraft. “Đã chọn” là lựa chọn cuối cùng của người dùng, ưu tiên hơn đề xuất ban đầu của người trợ giúp. Các chữ A/B chỉ có ý nghĩa trong từng câu hỏi, không dùng chung giữa các Q hoặc với lựa chọn kiến trúc.

Q1–Q28 là quyết định nghiệp vụ/phân công đã chốt và đang được áp dụng trong mã nguồn. Q29 chưa chọn hạ tầng, có thể hoãn đến trước public. Kết quả kiểm tra thực tế được ghi trong docs/quality/verification.md.

## Q1 — Công nghệ và cơ sở dữ liệu

**Các hướng đã trao đổi:**

- React + Vite, Express, TypeScript, Prisma; ban đầu gợi ý MySQL, sau đó người dùng yêu cầu xem hướng dùng PostgreSQL.
- Next.js + Prisma + PostgreSQL.
- Django + PostgreSQL, giao diện templates/fetch hoặc React.
- Spring Boot + Spring Data JPA + PostgreSQL + React.
- Laravel + Eloquent + PostgreSQL, giao diện Blade/fetch hoặc React.

**Đã chọn:** React + Vite cho frontend, Express cho backend, TypeScript cho cả hai, Prisma và PostgreSQL cho dữ liệu.

Phiên bản thư viện và cách tổ chức kiến trúc chưa được chọn qua Q1. Xem [ADR 0002](../adr/0002-typescript-postgresql.md) và [các lựa chọn kiến trúc](../architecture/alternatives.md).

## Q2 — Làng nghề

**Các hướng:** gốm Bát Tràng được đề xuất; có thể chọn làng nghề khác trong đề bài nếu nhóm muốn.

**Đã chọn:** làng gốm Bát Tràng.

## Q3 — Phạm vi bản đầu

**Các hướng:** làm đủ yêu cầu bắt buộc trước, hoặc mở rộng thêm các chức năng ngoài đề sau đó.

**Đã chọn:** bản demo thực hiện xuyên suốt toàn bộ yêu cầu bắt buộc với dữ liệu lưu trong cơ sở dữ liệu, có dữ liệu và tài khoản demo. Bao gồm ba vai trò, hồ sơ/duyệt xưởng, sản phẩm, lô/nhật ký/QR, bản đồ, báo giá/điều phối, tin cộng đồng, upload nhiều ảnh và tối ưu backend.

Giỏ hàng, thanh toán trực tuyến, chat và đặt lịch trải nghiệm nằm ngoài phạm vi bản đầu.

## Q4 — Local và website công khai

**Các hướng ban đầu:** ưu tiên bản local rồi làm public sau, hoặc cần public ngay từ đợt đầu.

**Đã chọn/điều chỉnh:** cần bộ tài liệu kế hoạch rõ ràng để nhiều người cùng triển khai, bao quát quá trình từ phát triển local đến website công khai. Không được chỉ dừng ở hướng dẫn demo local.

Nhà cung cấp, tài khoản hạ tầng, tên miền và ngày đưa lên public chưa được chỉ định. Xem [deployment.md](../guides/deployment.md).

## Q5 — Ai lựa chọn xưởng và chia đơn?

**Các hướng:**

- BQL lập phương án chia đơn, khách duyệt phương án tổng.
- Khách tự chọn giữa các xưởng chào giá và khả năng đáp ứng.

**Đã chọn:** khách hàng lựa chọn và chia đơn; BQL kiểm duyệt/giám sát, không lập phương án thay khách. Không làm thuật toán tự động tối ưu phân bổ trong bản đầu.

Xem [ADR 0001](../adr/0001-buyer-selects-workshops.md).

## Q6 — Chọn một hay nhiều xưởng, kiểm tra số lượng ra sao?

**Quy tắc được đưa ra:** có thể chọn một xưởng đáp ứng đủ, hoặc nhiều xưởng và nhập số lượng giao từng xưởng.

**Đã chọn:** cho phép một hoặc nhiều xưởng. Mỗi phần là số nguyên dương, không vượt số lượng xưởng chào; tổng phải bằng số lượng yêu cầu trước khi xác nhận toàn bộ đơn. Backend kiểm tra lại, không chỉ kiểm tra trên form.

Ví dụ yêu cầu 5.000 cốc: A chào tối đa 3.000, B tối đa 2.500; khách được chọn A 3.000 + B 2.000. A 3.500 hoặc tổng chỉ 4.500 đều không hợp lệ.

## Q7 — BQL có duyệt thường lệ từng giao dịch không?

**Các hướng:** BQL duyệt xưởng/tin cộng đồng, để khách tự giao dịch; hoặc đưa BQL vào bước duyệt từng giao dịch.

**Đã chọn/điều chỉnh:** BQL không duyệt thường lệ từng báo giá/đơn, nhưng phải biết và giám sát giao dịch để bảo vệ cả khách lẫn nghệ nhân; cần xử lý cả nguy cơ hai bên phối hợp làm sai.

Quyền giám sát/can thiệp được cụ thể hóa ở Q9 và Q17; không hiểu Q7 thành BQL không được xem giao dịch.

## Q8 — Ngân sách hosting

**Các hướng:** bắt buộc miễn phí hoặc chấp nhận hosting trả phí nhỏ nếu cần website/QR hoạt động ổn định.

**Đã chọn:** chấp nhận phương án trả phí nhỏ. Chưa chọn nhà cung cấp, mức tiền cụ thể hoặc mua dịch vụ.

## Q9 — BQL được giám sát và can thiệp đến đâu?

**Phương án đã trao đổi:** xem dữ liệu và lịch sử giao dịch; đánh dấu bất thường; yêu cầu giải trình; tạm dừng có lý do; không sửa hộ cam kết đã chốt.

**Đã chọn:** BQL xem toàn bộ báo giá, phân bổ, giá trị đơn, tiến độ và lịch sử thay đổi có người/thời điểm/lý do. Được đánh dấu, yêu cầu giải trình và tạm dừng; khách và xưởng thấy can thiệp. Không sửa hộ giá hoặc số lượng đã chốt.

Lịch sử trên website giúp truy vết, không tự chứng minh hàng đã giao hoặc tiền đã chuyển nếu các bên khai sai. Xem [ADR 0003](../adr/0003-auditable-supervision.md).

## Q10 — Một yêu cầu gồm một hay nhiều mặt hàng?

**A:** mỗi yêu cầu một mặt hàng với cùng quy cách; nhu cầu nhiều mặt hàng tạo các yêu cầu riêng.

**B:** một yêu cầu có nhiều mặt hàng, từng mặt hàng có báo giá/phân bổ riêng.

**Đã chọn: A.** Cần 5.000 cốc và 1.000 bình thì tạo hai yêu cầu. Yêu cầu 5.000 cốc vẫn có thể chia cho nhiều xưởng. “Một mặt hàng” không bắt buộc là sản phẩm có sẵn của một xưởng; khách có thể mô tả cốc đặt làm cùng mẫu, kích thước và logo.

## Q11 — Giới hạn theo báo giá hay công suất dùng chung?

**A:** kiểm tra số lượng theo cam kết trong từng báo giá; xưởng tự cân đối các đơn đã nhận.

**B:** thêm công suất chung theo thời gian/loại sản phẩm; đơn mới bị chặn khi hết công suất còn lại.

**Đã chọn: A, kèm quyền sửa báo giá chưa được chấp nhận.**

Ví dụ do người dùng xác nhận:

1. Xưởng chào 2.000 cho khách A và 2.000 cho khách B trên hai yêu cầu khác nhau.
2. A chấp nhận phần 2.000; cam kết với A được giữ nguyên.
3. Nếu báo giá cho B chưa được chấp nhận, xưởng được giảm số lượng chào B xuống 1.000 để cân đối công việc.

Nếu B đã chốt trước khi xưởng kịp giảm thì cả hai đơn vẫn có thể được ghi nhận; không có bộ đếm công suất chung tự chặn. Xem [ADR 0004](../adr/0004-per-bid-quantity-and-revisions.md).

Để giữ đúng cam kết và kiểm tra đồng thời, chốt phải đối chiếu phiên bản khách đã xem; báo giá đã đổi thì khách xem lại trước khi chấp nhận. Không tự đổi giá/số lượng thay khách. Cơ chế transaction cụ thể vẫn cần kiểm chứng khi cài đặt.

## Q12 — Ai xác nhận sản xuất, bàn giao và nhận hàng?

**Phương án đã trao đổi:** theo dõi riêng từng phần của xưởng; tổng hợp thành trạng thái toàn đơn.

**Đã chọn:** xưởng xác nhận bắt đầu và báo bàn giao phần mình; khách xác nhận nhận hàng. Order vào In Production khi có xưởng bắt đầu; chỉ Delivered khi khách xác nhận nhận đủ từ tất cả xưởng.

A đã giao xong, B đang làm thì đơn chưa Delivered. Bàn giao do xưởng thông báo khác với xác nhận nhận hàng của khách.

## Q13 — Bao nhiêu tài khoản đại diện một xưởng?

**Các hướng:** một đại diện hoặc nhiều nhân viên có phân quyền nội bộ.

**Đã chọn trước mắt:** mỗi xưởng có một tài khoản đại diện; mỗi tài khoản nghệ nhân đại diện một xưởng. Chưa làm nhiều nhân viên trong cùng xưởng.

Luồng đăng ký được chốt tiếp ở Q22: xưởng tự tạo tài khoản, BQL duyệt cho hoạt động. Không thêm tính năng nhân sự qua Q13.

## Q14 — Lô và QR khi nhiều xưởng làm cùng đơn

**Phương án đã trao đổi:** mỗi lô thuộc một xưởng và một sản phẩm, nhiều lô có thể hoàn thành một phần phân bổ.

**Đã chọn:** giữ nguồn gốc riêng từng xưởng và lô, không gom các xưởng thành một lô chung. Trang QR công khai câu chuyện xưởng, sản phẩm và nhật ký; thông tin riêng của khách và giá trị giao dịch chỉ người có quyền được xem.

Quan hệ một lô với phần phân bổ đã được hỏi và chốt tiếp ở Q26, không coi đó là kết luận có sẵn từ riêng Q14.

## Q15 — Khách sửa yêu cầu sau khi gửi

**Các hướng:** sửa nội dung đã gửi và phải xử lý lại các báo giá, hoặc giữ cố định sau khi gửi.

**Đã chọn:** chỉ sửa tự do khi còn bản nháp. Sau khi gửi, giữ nguyên để các xưởng chào trên cùng điều kiện; đổi mẫu, số lượng hoặc hạn giao thì hủy yêu cầu cũ và tạo yêu cầu mới. Việc hủy theo Q16.

## Q16 — Hủy và thuê xưởng tiếp

**Các hướng đã trao đổi:** trước/sau chốt có thể có quyền hủy khác nhau; trường hợp sau chốt gửi BQL xem xét; thuê thay thế có thể tạo yêu cầu mới thay vì sửa đơn cũ.

**Kết luận cuối cùng của người dùng:** bên muốn hủy gửi yêu cầu cho BQL. Nếu cần thuê tiếp, khách tự tạo yêu cầu báo giá mới. Việc gửi yêu cầu hủy chưa đồng nghĩa với giao dịch đã bị hủy.

Thiết kế cần giữ lịch sử và kết quả phần đã thực hiện; phạm vi tác động và cách tổng hợp trạng thái khi hủy một phần được cụ thể hóa trong [data-model.md](../architecture/data-model.md), không làm quy trình tự thay xưởng trong đơn đã chốt.

## Q17 — Tạm dừng cả đơn hay từng phần?

**A:** chỉ có thể dừng toàn bộ đơn; mọi xưởng đều bị khóa thao tác chuyển bước.

**B:** BQL chọn dừng một phần phân bổ hoặc toàn bộ đơn tùy phạm vi vấn đề.

**Đã chọn: B.** Nếu phần của Bình bị dừng thì An vẫn tiếp tục, trừ khi toàn đơn cũng bị dừng. Các bên vẫn xem và gửi giải trình/minh chứng; chỉ BQL cho tiếp tục có lý do. Hạn giao không tự thay đổi.

Tạm dừng giữ giao dịch để kiểm tra, khác với quyết định hủy. Chi tiết trước/sau khi tạo Order được mô tả trong thiết kế.

## Q18 — Nội dung nào cần BQL duyệt?

**Đề xuất ban đầu:** hồ sơ và sửa mốc nhật ký đã công khai cần duyệt; các nội dung khác xưởng tự quản lý.

**Điều chỉnh cuối cùng của người dùng:** BQL **chỉ duyệt hồ sơ xưởng ban đầu và các thay đổi trong hồ sơ đó**. Nhật ký không cần duyệt. Xưởng tự đăng/sửa sản phẩm và nhật ký; BQL có thể chủ động kiểm tra định kỳ các thông tin còn lại.

Không giữ đề xuất cũ yêu cầu duyệt nhật ký. Việc lưu lịch sử phục vụ giám sát không tạo ra hàng chờ duyệt. Phạm vi hồ sơ và thông tin vận hành được hỏi và chốt tiếp ở Q21.

## Q19 — Phân công TV1, TV2, TV3

**Các hướng:** một FE/hai BE có hỗ trợ form; hoặc cả ba theo nghiệp vụ fullstack; hoặc chỉ định lại theo kỹ năng thực tế.

**Đã chọn:** TV1 phụ trách chính FE; TV2 phụ trách BE tài khoản, xưởng, sản phẩm, ảnh, tin; TV3 phụ trách BE báo giá, đơn, truy xuất và giám sát. TV2/TV3 hỗ trợ form thuộc phần mình để TV1 không làm toàn bộ giao diện.

Đầu việc, phụ thuộc và nghiệm thu nằm trong [work-breakdown.md](../planning/work-breakdown.md). Không tự đổi phân công sang hai FE/một BE.

## Q20 — Thời gian

**Đã chọn:** ghi theo bốn tuần phát triển; tuần 5 có thể dành kiểm tra thêm. Không tự gán ngày bắt đầu, ngày thi hoặc số giờ mỗi thành viên.

Kiểm thử có trong từng tuần, tuần 5 là dự phòng chứ không phải chỗ dồn chức năng bắt buộc. Xem [roadmap.md](../planning/roadmap.md).

## Q21 — Phạm vi hồ sơ phải duyệt

**Các hướng:** tách thông tin vận hành tự cập nhật, hoặc cả giờ/trạng thái đón khách cũng cần duyệt.

**Đã chọn:** tên/người đại diện, câu chuyện, ảnh xưởng, địa chỉ/tọa độ, liên hệ, chuyên môn và chứng nhận thuộc hồ sơ cần duyệt. Giờ mở cửa/trạng thái đón khách là thông tin vận hành, xưởng tự cập nhật.

## Q22 — Đăng ký và duyệt tài khoản xưởng

**Đề xuất ban đầu:** buyer tự đăng ký, BQL tạo tài khoản đại diện xưởng rồi xét hồ sơ.

**Điều chỉnh cuối cùng:** xưởng tự tạo tài khoản và BQL duyệt. Buyer tự đăng ký; tài khoản xưởng chờ duyệt hoàn thiện hồ sơ, chỉ được hoạt động đăng sản phẩm/chào giá sau khi BQL duyệt hồ sơ ban đầu.

Không tiếp tục yêu cầu BQL tạo sẵn mọi tài khoản xưởng. Chức năng xác minh/cấp quyền hoạt động của BQL theo đề bài được thể hiện ở bước duyệt tài khoản/hồ sơ này.

## Q23 — Xưởng nhận yêu cầu và quyền xem báo giá

**Đã chọn:** gửi yêu cầu tới xưởng đã duyệt có chuyên môn đúng phân loại. Xưởng chỉ xem báo giá của mình; buyer sở hữu yêu cầu và BQL xem tất cả. Lúc chốt kiểm tra lại xưởng vẫn đủ điều kiện nhận đơn.

Danh sách được mời được lưu tại lần gửi để có hộp yêu cầu/lưu vết; lời mời không tự bảo đảm điều kiện vẫn hợp lệ ở thời điểm chốt.

## Q24 — Có hạn nhận báo giá riêng không?

**Các hướng:** chỉ hạn giao; hoặc thêm hạn đóng nhận/chốt báo giá.

**Đã chọn:** chỉ có hạn giao. Yêu cầu còn mở được chào/sửa/chốt nếu ngày giao cam kết còn hợp lệ và không muộn hơn hạn khách yêu cầu. Không thêm trường biddingDeadline hoặc tự áp dụng quy tắc hết hạn nhận báo giá từ bản thiết kế cũ.

## Q25 — Cấu trúc và quyền sửa/rút báo giá

**Đã chọn:** một đơn giá VND, số lượng tối đa, ngày giao; một báo giá hiện hành/xưởng/yêu cầu. Được sửa hoặc rút khi chưa chốt và yêu cầu còn mở, có lưu lịch sử.

Bản đầu chưa thêm giá bậc, số lượng tối thiểu riêng hoặc nhiều tiền tệ. Quy tắc đã chốt về revision, số lượng và điều kiện xưởng vẫn áp dụng.

## Q26 — Một lô có chia cho nhiều đơn không?

**Các hướng:** một lô tối đa một allocation; hoặc chia cùng một lô cho nhiều đơn và quản lý lượng đã phân bổ.

**Đã chọn:** mỗi lô tối đa một phần phân bổ, một phần nhiều lô. Lô triển lãm có thể không gắn đơn. Nếu 3.000 cốc được chia cho hai khách thì tạo các lô riêng, không dùng một lô chung để cấp 2.000/1.000 cho hai đơn.

## Q27 — Bàn giao/nhận một lần hay nhiều đợt?

**Các hướng:** nhận đủ một lần mỗi phần; giao nhiều đợt; hoặc không bắt buộc gắn đủ lô trước bàn giao.

**Đã chọn:** mỗi phần phân bổ bàn giao/nhận đủ một lần. Trước báo bàn giao phải có các lô liên kết tổng đúng số lượng và có nhật ký/ảnh. Hai lô 1.000 có thể hoàn thành một phần 2.000, nhưng xác nhận nhận đủ 2.000 một lần.

## Q28 — Phạm vi BQL được duyệt hủy

**Các hướng:** hủy nguyên phần chưa nhận sau khi xem giải trình; chỉ hủy trước sản xuất; hoặc phạm vi khác.

**Đã chọn:** BQL được hủy nguyên allocation buyer chưa xác nhận nhận hàng, kể cả đã bắt đầu hoặc báo bàn giao, sau khi xem giải trình. Phần đã nhận không bị hủy; chưa hủy lẻ một số chiếc trong một allocation.

Order chỉ hoàn tất thành công khi đủ hàng; kết thúc có phần hủy phải thể hiện số đã nhận/đã hủy. Tên enum triển khai có thể biểu diễn kết quả này, không được gán nhầm Delivered.

## Q29 — Hạ tầng, chi phí và thời điểm chọn

**Đã biết:** chưa có hosting/tên miền. Người dùng yêu cầu đưa phương án/giá để lựa chọn và hỏi có thể chọn sau khi local hoàn thành không.

**Trạng thái:** chưa chọn nhà cung cấp/gói/ngân sách/tên miền. Có thể hoàn thành local rồi chọn trước public; không chặn FE/BE phát triển. Bảng giá tham khảo và phần chi phí chưa gồm nằm trong [deployment.md](../guides/deployment.md).

Chưa mua dịch vụ, tạo tài khoản nhà cung cấp hoặc deploy. Không biến đề xuất DigitalOcean/Caddy/Docker thành quyết định hạ tầng đã được duyệt.

## Kiến trúc đã chốt

Người dùng đã chốt **B bên ngoài + A trong từng module + H1**: một backend chia module nghiệp vụ; mỗi module có Controller, Business, Data; Express phục vụ React build cùng origin khi public. Microservices chỉ còn là phương án đã so sánh, không phải hướng đang triển khai. Xem [alternatives.md](../architecture/alternatives.md) và [ADR 0005](../adr/0005-modular-monolith-same-origin.md).

Các chữ A/B của Q10/Q11/Q17 vẫn chỉ có ý nghĩa trong từng câu hỏi. Việc FE/BE làm song song qua contract chung được cụ thể hóa trong [roadmap.md](../planning/roadmap.md).
