# Phân công chi tiết TV1–TV3

Trạng thái: phân công và lịch tương đối đã chốt qua Q19–Q20; bộ khung đã triển khai các luồng dưới đây; từng thành viên cần tiếp nhận và nghiệm thu phần mình theo tiêu chí trong bảng. Bốn tuần phát triển, tuần 5 có thể dùng kiểm tra thêm. Không có ngày bắt đầu, ngày thi hoặc số giờ/người được tự gán.

Đọc cùng [modules.md](../architecture/modules.md), [roadmap.md](roadmap.md), [question-choices.md](../decisions/question-choices.md). Các ID dưới đây dùng để phối hợp và nghiệm thu, chưa được tạo thành GitHub Issues.

## Phần việc chính của từng thành viên

| Thành viên | Chịu trách nhiệm cuối cùng                                                                                   | Phần hỗ trợ bắt buộc                                                                    |
| ---------- | ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------- |
| TV1        | React, bố cục/điều hướng, trang công khai, bản đồ, luồng buyer, responsive và tích hợp FE                    | Cung cấp form/thành phần dùng chung; nghiệm thu các form TV2/TV3 và luồng xuyên suốt    |
| TV2        | BE identity/workshops/catalog/community/media; môi trường, điều phối schema/migration và cấu hình triển khai | Form hồ sơ/duyệt, sản phẩm, tin theo UI chung; phối hợp TV3 về database                 |
| TV3        | BE quotations/traceability; transaction, tiến độ, Hold/hủy, lịch sử và kiểm thử đồng thời                    | Form nghệ nhân chào giá, lô/nhật ký, thao tác giám sát/hủy; nối với màn tiến độ của TV1 |

Chủ trì không có nghĩa chỉ mình người đó được sửa file. Người hỗ trợ gửi phần việc qua chủ trì trước khi tích hợp; một quy tắc chỉ có một nơi cài đặt. TV1 không phải làm toàn bộ màn hình một mình.

## Nơi tiếp nhận mã hiện tại

| Thành viên | Thư mục làm việc chính                                                                       | Việc tiếp nhận trước                                                                                                 |
| ---------- | -------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| TV1        | apps/web/src/features, ui, main.tsx, styles.css                                              | Chạy demo buyer, kiểm tra mobile/desktop, chuẩn hóa trải nghiệm và kiểm tra các form TV2/TV3                         |
| TV2        | apps/server/src/modules/identity, workshops, catalog, community, media; prisma; scripts; ops | Chạy đăng ký/duyệt/upload, tiếp nhận migration và hướng dẫn local/public. Q29/REL-02 vẫn chờ lựa chọn                |
| TV3        | apps/server/src/modules/quotations, traceability; apps/server/tests                          | Chạy test giao dịch, giải thích Serializable/revision, kiểm tra nhật ký và giám sát nhiều xưởng                      |
| Chung      | packages/contracts, docs                                                                     | Thay interface phải cập nhật FE/BE và tài liệu cùng đợt; đối chiếu quality/verification.md trước đánh dấu nghiệm thu |

Các bảng tuần giữ thứ tự phụ thuộc và tiêu chí hoàn thành để phân công/tiếp nhận; không tạo lại tính năng đã có. Nhóm tập trung review, kiểm tra trên máy của từng thành viên và hoàn thiện phần chưa đạt. REL-01 đã thử đóng gói/restore local, REL-02 và kiểm tra HTTPS/QR ngoài mạng chưa xong.

## Tuần 1 — Nền tảng và một luồng nối thật

Phiếu giao việc chi tiết theo mã **FE = TV1, BE1 = TV2, BE2 = TV3** ở [week-1.md](week-1.md), gồm nơi làm, đầu ra và tiêu chí nghiệm thu trên bộ mã hiện tại. Các ID gốc bên dưới được giữ để đối chiếu kế hoạch toàn dự án.

| ID     | Chủ trì | Đầu việc                                                                  | Phụ thuộc/phối hợp                                 | Đầu ra nghiệm thu                                                                                 |
| ------ | ------- | ------------------------------------------------------------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| FND-01 | TV2     | Workspaces, Node/npm, Express/React, PostgreSQL, cấu hình local và script | Cả ba cùng thử checkout                            | Đọc README chạy được; database/ảnh/test có nơi riêng, frontend gọi backend thật                   |
| FND-02 | TV2     | Quy ước lỗi, phiên/CSRF và contract nền tảng                              | TV1 chốt shape FE; TV3 cung cấp contract giao dịch | Schema/ví dụ JSON cùng mã lỗi được chia sẻ, không tự suy ra ở hai phía                            |
| FE-01  | TV1     | Layout, điều hướng, form, trạng thái tải/trống/lỗi và fetch chung         | FND-02                                             | Khung giao diện ba vai trò, label/bàn phím và lỗi nhập liệu nhất quán                             |
| ID-01  | TV2     | Đăng ký buyer/xưởng, đăng nhập/logout, vai trò và trạng thái chờ duyệt    | FND-01, FND-02; Q22 đã chốt                        | Xưởng tự đăng ký, chưa duyệt bị giới hạn; không tự cấp ADMIN; phiên logout hết hiệu lực           |
| MED-01 | TV2     | Upload nhiều ảnh, master/thumbnail, metadata và đọc theo quyền            | FND-01, ID-01                                      | Ảnh thật được tối ưu; chặn file sai/ảnh riêng; có lỗi rõ cho form                                 |
| DB-01  | TV3     | Schema và contract RFQ/BidRevision/Order/Allocation/Hold/Batch            | Phối hợp migration với TV2; dùng Q23–Q28           | Mô hình đủ để hai phía bắt đầu; giữ giá/số lượng và lịch sử, không tạo trạng thái tự do từ client |
| FE-02  | TV1     | Màn đăng ký/đăng nhập và điều hướng theo phiên                            | FE-01, ID-01                                       | Đi hết đăng ký/đăng nhập/logout qua backend thật, lỗi hiện đúng                                   |

Mốc cuối tuần: cả ba chạy cùng dự án; một thao tác FE → BE → PostgreSQL hoạt động, không chỉ có màn hình mẫu.

## Tuần 2 — Triển lãm và chốt đơn nhiều xưởng

| ID      | Chủ trì | Đầu việc                                                             | Phụ thuộc/phối hợp                                         | Đầu ra nghiệm thu                                                                             |
| ------- | ------- | -------------------------------------------------------------------- | ---------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| WS-01   | TV2     | Hồ sơ ban đầu/thay đổi, BQL duyệt/từ chối; dữ liệu pins và đón khách | ID-01, MED-01; Q21–Q22                                     | Bản cũ công khai đến khi bản mới duyệt; ảnh chờ duyệt không lộ; có form duyệt                 |
| CAT-01  | TV2     | Sản phẩm/phân loại, lọc, ảnh, form quản lý sản phẩm                  | WS-01, MED-01                                              | Đúng chủ; không duyệt trước sản phẩm; có phân trang/thumbnail và lịch sử                      |
| NEWS-01 | TV2     | Tin cộng đồng và form quản lý BQL                                    | ID-01, MED-01                                              | Chỉ BQL quản lý; công khai đúng tin đã công bố                                                |
| FE-03   | TV1     | Trang đầu, danh mục/xưởng/sản phẩm/tin và bản đồ                     | Contract WS-01/CAT-01/NEWS-01; tích hợp ngay từng phần sẵn | Giao diện gốm Bát Tràng, pins/popup và liên kết; lọc bằng fetch; dùng được mobile             |
| QTE-01  | TV3     | Tạo/sửa nháp/gửi RFQ, lời mời đúng chuyên môn và quyền xem           | DB-01, WS-01, ID-01; Q23–Q24                               | Sau gửi không sửa nội dung; chỉ hạn giao; xưởng nhận yêu cầu đúng điều kiện                   |
| QTE-02  | TV3     | Chào/sửa/rút báo giá, phiên bản và form chào giá nghệ nhân           | QTE-01; Q25                                                | Mỗi xưởng một báo giá hiện hành; bản cũ còn lịch sử; không lộ báo giá xưởng khác              |
| QTE-03  | TV3     | Chốt phân bổ nguyên tử và các test chốt/sửa đồng thời                | QTE-02                                                     | Đơn 5.000 chia 3.000/2.000; sai tổng/quá mức/revision cũ bị từ chối; chốt hai lần chỉ một đơn |
| FE-04   | TV1     | Form RFQ, so sánh báo giá, nhập phân bổ, xử lý lỗi chốt              | FE-01, contract QTE-01..03; phối hợp TV3                   | Hiển thị tổng/giá và lỗi; khi báo giá đổi khách phải xem lại; chốt qua backend thật           |

Mốc cuối tuần: triển lãm dùng được, luồng yêu cầu → chào giá → chọn nhiều xưởng → Order đã tích hợp. TV3 báo sớm nếu QTE-03 trễ; không đẩy phần chốt sang tuần cuối.

## Tuần 3 — Truy xuất, thực hiện đơn và giám sát

| ID       | Chủ trì | Đầu việc                                                                           | Phụ thuộc/phối hợp                         | Đầu ra nghiệm thu                                                                                                       |
| -------- | ------- | ---------------------------------------------------------------------------------- | ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| TRC-01   | TV3     | Tạo lô, nhật ký/ảnh, lịch sử, QR; form lô/nhật ký và BQL ghi nhận kiểm tra lô      | CAT-01, MED-01, DB-01; Q26                 | Lô đúng nguồn, tối đa một allocation, nhật ký không chờ duyệt; QR thật; lưu lần kiểm tra/kết quả/ghi chú đúng quyền     |
| ORD-01   | TV3     | Bắt đầu/bàn giao/nhận; liên kết đủ lô và tổng hợp tiến độ                          | QTE-03, TRC-01; Q27–Q28                    | Một lần nhận đủ/phần; đúng số lượng lô; chưa nhận đủ mọi phần thì chưa Delivered                                        |
| SUP-01   | TV3     | Danh sách giám sát/cờ bất thường, Hold riêng/toàn đơn, hủy, giải trình và form BQL | ORD-01, ID-01; Q28                         | BQL đánh dấu giao dịch có lưu vết; dừng B không khóa A; phần đã nhận được giữ; can thiệp có người/lý do/thời điểm       |
| FE-05    | TV1     | Trang truy xuất công khai, đơn/phần việc, lịch sử và trạng thái Hold               | Contract TRC-01/ORD-01/SUP-01              | Không lộ dữ liệu riêng qua QR; buyer xác nhận đúng phần; nhận biết can thiệp BQL                                        |
| ADMIN-01 | TV2     | Khu vực BQL/hồ sơ/sản phẩm/tin và ghi nhận kiểm tra sản phẩm bằng UI chung         | FE-01, WS-01/CAT-01/NEWS-01; TV1 review UI | Form dùng chung; lưu lần kiểm tra/kết quả/ghi chú và lịch sử cho BQL/chủ xưởng theo quyền; TV1 không phải viết lại form |
| QA-01    | TV2     | Test phân quyền, hồ sơ/ảnh pending, lỗi upload và phiên                            | ID-01, WS-01, MED-01                       | Đổi ID/role, thiếu CSRF hoặc lấy ảnh riêng đều bị chặn đúng                                                             |

Mốc cuối tuần: đủ chức năng bắt buộc và quy tắc bổ sung đã chốt, chạy được kịch bản ba vai trò trên dữ liệu thật. BQL kiểm tra sản phẩm/lô định kỳ, không duyệt nhật ký.

## Tuần 4 — Hoàn thiện, nghiệm thu và chuẩn bị public

| ID      | Chủ trì | Đầu việc                                                                                    | Phụ thuộc/phối hợp                                    | Đầu ra nghiệm thu                                                                                              |
| ------- | ------- | ------------------------------------------------------------------------------------------- | ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| QA-02   | TV3     | Test tích hợp/race chốt, sửa/rút, Hold/hủy/nhận; quyền/lịch sử cờ bất thường và kiểm tra lô | QTE-03, ORD-01, SUP-01, TRC-01; TV2 kiểm tra sản phẩm | Kết quả tương ứng thứ tự hợp lệ; không sai giá/số lượng/lịch sử; ghi nhận kiểm tra và can thiệp đọc đúng quyền |
| UI-01   | TV1     | Responsive, bàn phím/label, loading/error, URL sâu và lỗi bản đồ                            | FE-03..05; TV2/TV3 hỗ trợ phần mình                   | Các vai trò dùng được mobile/desktop; refresh trang chi tiết không lỗi                                         |
| REL-01  | TV2     | Build production, cấu hình app/DB/ảnh/HTTPS, migration, backup/restore                      | FND-01, schema đã tích hợp; đọc deployment            | Chạy cấu hình production và restore riêng; giữ dữ liệu/ảnh sau tái tạo app                                     |
| REL-02  | TV2     | Đưa lên hạ tầng public đã được người dùng chọn                                              | REL-01 và quyết định Q29 còn chờ                      | URL HTTPS thật, cookie/CSRF, QR mạng ngoài; không đánh dấu đã deploy chỉ vì có config                          |
| DEMO-01 | TV1     | Kịch bản demo, ảnh/dữ liệu minh họa, nghiệm thu toàn luồng                                  | Cả ba; TV2 seed, TV3 giải thích trạng thái            | Mỗi người tự trình diễn và giải thích được phần mình; dữ liệu demo không giả xác minh thật                     |

Mốc cuối tuần: bản có thể vấn đáp, README/lệnh chạy khớp thực tế. Nếu Q29 chưa chọn, ghi rõ public đang chờ hạ tầng; không thay bằng tuyên bố đã triển khai. Việc chọn/mua dịch vụ không tự thực hiện theo bảng phân công.

## Tuần 5 — Tùy chọn kiểm tra thêm

| ID     | Chủ trì | Đầu việc                                                      | Phụ thuộc             | Đầu ra                                                        |
| ------ | ------- | ------------------------------------------------------------- | --------------------- | ------------------------------------------------------------- |
| QA-03  | TV3     | Regression toàn bộ giao dịch và các nhánh ngoại lệ            | QA-02                 | Sửa lỗi có kiểm tra lại, không thêm nghiệp vụ bắt buộc mới    |
| UI-02  | TV1     | Diễn tập vấn đáp, kiểm tra đa thiết bị và sửa lỗi giao diện   | DEMO-01               | Demo trôi chảy, màn hình nhỏ và QR dùng được                  |
| REL-03 | TV2     | Kiểm tra checkout sạch, môi trường public và restore lần cuối | REL-01, REL-02 nếu có | Hướng dẫn người khác làm theo được, bản backup khôi phục được |

Kiểm thử đã nằm trong từng tuần; tuần 5 là phần dự phòng, không phải nơi dồn mọi kiểm thử hoặc chức năng còn thiếu.

## Quy tắc bàn giao và đánh dấu xong

1. Mỗi task có chủ trì, contract, dữ liệu/phiên bản migration liên quan, caller FE/BE, kiểm tra hành vi và ví dụ demo.
2. FE có thể dùng fixture đúng contract trong lúc phát triển; bàn giao phải nối backend/PostgreSQL thật, không fallback sang dữ liệu giả khi request lỗi.
3. TV2 điều phối migration; TV3 gửi thay đổi giao dịch/truy xuất để tích hợp, không reset dữ liệu của người khác.
4. Thay contract thì sửa schema/ví dụ và caller trong cùng đợt tích hợp. Không coi compile thành công là đủ nghiệm thu nghiệp vụ.
5. Báo sớm phụ thuộc trễ để đổi thứ tự phần độc lập; không tự bỏ yêu cầu bắt buộc. Mọi đổi phạm vi hoặc quy tắc phải ghi vào [question-choices.md](../decisions/question-choices.md) và được người dùng chọn.
