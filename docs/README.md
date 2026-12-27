# Lộ trình KickOff Store

Mỗi giai đoạn có một file, viết theo cùng một khung:

1. **Giai đoạn này là gì, vì sao cần**: lý thuyết.
2. **Áp dụng vào KickOff Store**: làm gì, ở file nào.
3. **Vì sao chọn cách này**: so với cách khác.
4. **Lỗi người mới hay gặp**.
5. **Tự kiểm tra**: trả lời được thì sang giai đoạn sau.

| # | Giai đoạn | File | Trạng thái |
|---|---|---|---|
| 1 | Khám phá và yêu cầu | [01-discovery.md](01-discovery.md) | Xong |
| 2 | Phân tích phần mềm | [02-analysis.md](02-analysis.md) | Xong |
| 3 | Thiết kế UI/UX | [03-ui-ux.md](03-ui-ux.md) | Xong |
| 4 | Kiến trúc hệ thống | [04-architecture.md](04-architecture.md) | Xong |
| 5 | Khởi tạo dự án | [05-setup.md](05-setup.md) | Xong |
| 6 | Phát triển | [06-development.md](06-development.md) | Xong |
| 7 | Tích hợp | [07-integration.md](07-integration.md) | Xong, SePay mới thử bằng webhook giả lập |
| 8 | Kiểm thử | [08-testing.md](08-testing.md) | Xong |
| 9 | Triển khai | [09-deployment.md](09-deployment.md) | Có đủ file và hướng dẫn, chưa đưa lên Internet |
| 10 | Tài liệu và bảo trì | [10-documentation.md](10-documentation.md) | Xong |

Danh sách API: [api.md](api.md). Cách chạy dự án: [HUONG-DAN-CHAY.md](../HUONG-DAN-CHAY.md). Giải thích code: [backend](../HUONG-DAN-BACKEND.md), [frontend](../HUONG-DAN-FRONTEND.md).

CI/CD, logging và monitoring được bỏ khỏi lộ trình vì chưa học tới.

## Học thế nào cho hiệu quả

- Đọc phần lý thuyết, rồi **mở đúng file code được nhắc tới** và tìm đoạn tương ứng.
- Gặp từ mới thì ghi lại bằng lời của bạn. Không diễn đạt lại được là chưa hiểu.
- Các giai đoạn không phải đường một chiều. Khi code mà thấy yêu cầu sai, hãy quay lại sửa tài liệu trước rồi mới sửa code.
