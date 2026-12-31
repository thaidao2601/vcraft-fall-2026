# Tài liệu vCraft

Mỗi thư mục có một mục đích. Mã nguồn hiện tại là bộ khung đã có các luồng bắt buộc; trạng thái kiểm chứng được ghi riêng, không suy ra từ kế hoạch.

Thành viên mới bắt đầu từ [CONTRIBUTING.md](../CONTRIBUTING.md) để biết cách clone/pull và bàn giao thay đổi.

| Tài liệu                                                       | Dùng để làm gì                                             |
| -------------------------------------------------------------- | ---------------------------------------------------------- |
| [requirements/assignment.md](requirements/assignment.md)       | Đề gốc, giữ nguyên nội dung                                |
| [requirements/scope.md](requirements/scope.md)                 | Phạm vi và quy tắc đã chốt                                 |
| [decisions/question-choices.md](decisions/question-choices.md) | Toàn bộ Q1–Q29, các điều chỉnh cuối                        |
| [adr/](adr/)                                                   | Lý do của các quyết định kiến trúc/nghiệp vụ               |
| [architecture/design.md](architecture/design.md)               | Sơ đồ và cách tổ chức mã                                   |
| [architecture/modules.md](architecture/modules.md)             | Trách nhiệm từng module và từng tầng                       |
| [architecture/data-model.md](architecture/data-model.md)       | Quan hệ, trạng thái, ràng buộc, nơi lưu dữ liệu            |
| [architecture/alternatives.md](architecture/alternatives.md)   | Các hướng kiến trúc đã so sánh, chỉ dùng tra cứu           |
| [reference/http.md](reference/http.md)                         | HTTP interface, schema, lỗi và ví dụ cho FE/BE             |
| [planning/roadmap.md](planning/roadmap.md)                     | Mốc bốn tuần, cách làm song song và tiêu chí nghiệm thu    |
| [planning/work-breakdown.md](planning/work-breakdown.md)       | ID công việc, TV1/TV2/TV3, phụ thuộc, đầu ra               |
| [planning/week-1.md](planning/week-1.md)                       | Phiếu giao tuần 1 theo FE, BE1, BE2 và tiêu chí nghiệm thu |
| [guides/development.md](guides/development.md)                 | Làm việc local và bảo trì schema                           |
| [guides/demo.md](guides/demo.md)                               | Chạy thử ba vai trò và trình diễn                          |
| [guides/deployment.md](guides/deployment.md)                   | Public, secrets, HTTPS, QR, sao lưu/khôi phục              |
| [quality/verification.md](quality/verification.md)             | Đã kiểm tra gì, kết quả và phần còn chờ                    |

Thứ tự tiếp nhận: README gốc → development → scope/Q → modules → work-breakdown. Thuật ngữ chuẩn ở [GLOSSARY.md](../GLOSSARY.md). Khi đổi quy tắc nghiệp vụ phải thống nhất với người dùng và cập nhật Q/ADR tương ứng.
