# Giai đoạn 1: Khám phá và yêu cầu

## 1. Giai đoạn này là gì, vì sao cần

Trước khi viết code, cần trả lời bốn câu:

| Câu hỏi | Nếu bỏ qua thì sao |
|---|---|
| Làm **cái gì**? | Mỗi ngày thêm một ý, không bao giờ xong |
| Làm **cho ai**? | Tính năng nhiều nhưng không ai cần |
| **Vì sao** họ dùng? | Không biết phần nào quan trọng để làm trước |
| **Không làm** gì? | Dự án phình ra, dễ bỏ dở |

Lý do kinh tế: sai lầm càng phát hiện muộn càng tốn công sửa. Đổi một dòng trong tài liệu mất một phút. Đổi cùng ý đó khi đã có bảng, API và giao diện thì phải sửa cả ba nơi.

### Vài khái niệm

- **Yêu cầu chức năng**: hệ thống *làm được gì*. Ví dụ: khách thêm áo vào giỏ.
- **Yêu cầu phi chức năng**: hệ thống làm việc đó *tốt đến mức nào*. Ví dụ: mật khẩu phải được băm.
- **Phạm vi (scope)**: ranh giới giữa làm và không làm.
- **MVP** (sản phẩm khả dụng tối thiểu): bản nhỏ nhất mà người dùng đã làm được việc chính. Với một shop, việc chính là *tìm áo → đặt mua*.

## 2. Áp dụng vào KickOff Store

### Ý tưởng

Website bán áo bóng đá: áo câu lạc bộ, đội tuyển, áo retro, có in tên và số theo ý khách.

### Vấn đề cần giải quyết

Một mẫu áo có nhiều lựa chọn: size, phiên bản (fan, player, retro), tay áo, tên và số in. Bán qua tin nhắn thì dễ nhầm và khó biết còn hàng hay không. Website cho khách tự chọn, và hệ thống tự kiểm tra kho.

### Người dùng

Phần này là **giả định** suy ra từ thiết kế. Hãy sửa nếu bạn có thông tin thật.

| Người dùng | Họ muốn gì |
|---|---|
| Khách vãng lai | Xem áo, lọc theo đội, xem giá mà không cần tài khoản |
| Khách hàng | Đặt hàng, theo dõi đơn, lưu áo yêu thích |
| Quản trị viên | Thêm áo, chỉnh kho, xử lý đơn |

### Phạm vi

| Mức | Tính năng |
|---|---|
| **Phải có (MVP)** | Xem và lọc sản phẩm, đăng nhập, giỏ hàng, đặt hàng COD, quản trị sản phẩm và đơn |
| **Nên có** | Chuyển khoản qua SePay, đánh giá, yêu thích |
| **Làm sau** | Thiết kế áo riêng, AI thử áo, dashboard thống kê thật |
| **Không làm** | Quản lý cầu thủ (đã bỏ), ứng dụng điện thoại, nhiều người bán |

Cách chia này gọi là **MoSCoW** (Must, Should, Could, Won't). Cột "Không làm" quan trọng ngang cột "Phải có": khi có ý mới, bạn so với bảng này thay vì làm ngay.

### Tiêu chí hoàn thành MVP

Khách mới có thể tự đăng ký, tìm áo, chọn size, đặt COD, và quản trị viên thấy đơn đó để xử lý. Mọi bước dùng dữ liệu thật trong database.

### Hai điểm đang mâu thuẫn, cần bạn chốt

| Điểm | Frontend (theo Figma) | Backend | Đề xuất |
|---|---|---|---|
| Tiền tệ | USD, miễn phí ship từ $150 | VND, phí ship 30.000đ, miễn phí từ 1.000.000đ | Dùng **VND**, vì SePay là chuyển khoản trong nước |
| Thanh toán | Thẻ Visa/Mastercard | COD và chuyển khoản | Dùng **COD + SePay**, vì nhận thẻ cần cổng thanh toán riêng |

Đây là ví dụ thật cho thấy vì sao cần giai đoạn này: hai nửa dự án được làm theo hai hình dung khác nhau, và phải sửa ở giai đoạn 7.

## 3. Vì sao làm theo cách này

- **Vì sao viết ra, không chỉ nhớ trong đầu?** Vài tuần sau bạn sẽ quên lý do. Mâu thuẫn tiền tệ ở trên chỉ lộ ra khi đặt hai bên cạnh nhau trên giấy.
- **Vì sao đã bỏ `players`?** Khách mua áo theo đội và mùa giải. Bảng cầu thủ thêm ba bảng và nhiều API mà không giúp khách mua dễ hơn.
- **Vì sao AI thử áo để sau?** Nó hấp dẫn nhưng không có nó khách vẫn mua được. Không có giỏ hàng thì không.

## 4. Lỗi người mới hay gặp

- Bắt đầu bằng "dùng công nghệ gì" thay vì "giải quyết việc gì".
- Coi mọi tính năng đều là "phải có".
- Ghi yêu cầu mơ hồ như "trang phải nhanh". Hãy ghi thứ đo được: "danh sách 20 sản phẩm hiện trong 2 giây".

## 5. Tự kiểm tra

1. Kể ba thứ KickOff Store sẽ **không** làm và lý do.
2. "Mật khẩu phải được băm" là yêu cầu chức năng hay phi chức năng?
3. Nếu chỉ còn một tuần, bạn giữ tính năng nào?

<details>
<summary>Gợi ý trả lời</summary>

1. Quản lý cầu thủ, app điện thoại, nhiều người bán. Chúng không phục vụ trực tiếp luồng tìm áo và đặt mua.
2. Phi chức năng, thuộc nhóm bảo mật.
3. Xem sản phẩm, giỏ hàng, đặt COD. Đó là đường ngắn nhất để có một đơn hàng thật.

</details>

Tiếp theo: [Giai đoạn 2](02-analysis.md) biến các ý trên thành yêu cầu đủ rõ để code.
