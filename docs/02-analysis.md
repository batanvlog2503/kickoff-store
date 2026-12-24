# Giai đoạn 2: Phân tích phần mềm

## 1. Giai đoạn này là gì, vì sao cần

Giai đoạn 1 nói "khách đặt được hàng". Câu đó chưa đủ để code: hết hàng thì sao? Khách bấm hai lần thì sao? Ai được hủy đơn? Phân tích là tìm và trả lời những câu này **trước** khi viết code.

| Tài liệu | Trả lời câu hỏi | Dạng |
|---|---|---|
| **SRS** (đặc tả yêu cầu) | Hệ thống phải làm những gì? | Danh sách có mã số |
| **Use case** | Ai làm được việc gì? | Sơ đồ, kịch bản |
| **User story** | Người dùng cần gì, để làm gì? | Một câu ngắn |
| **Workflow** | Các bước diễn ra theo thứ tự nào? | Sơ đồ luồng |

Bốn thứ này nhìn cùng một hệ thống từ bốn góc, không phải bốn việc tách rời.

## 2. Áp dụng vào KickOff Store

### 2.1. SRS

Mỗi yêu cầu có mã để nhắc lại được: tên nhánh git, tên test hoặc commit có thể ghi `FR-12`.

Cột trạng thái phản ánh **code backend hiện tại**.

| Mã | Yêu cầu | Module | Trạng thái |
|---|---|---|---|
| FR-01 | Đăng ký bằng email, email không trùng | `users` | Có |
| FR-02 | Đăng nhập, làm mới token, đăng xuất | `auth` | Có |
| FR-03 | Quên và đặt lại mật khẩu qua email | `auth`, `mail` | Có |
| FR-04 | Xem và tìm sản phẩm, lọc theo đội, mùa, giải | `products` | Có |
| FR-05 | Xem biến thể: size, phiên bản, giá, còn hàng | `product-variants` | Có |
| FR-06 | Thêm, sửa, xóa hàng trong giỏ | `carts` | Có |
| FR-07 | Đặt hàng từ giỏ, tự trừ kho | `orders` | Có |
| FR-08 | Khách hủy đơn khi chưa xác nhận | `orders` | Có |
| FR-09 | Admin chuyển trạng thái đơn | `orders` | Có |
| FR-10 | Lưu sản phẩm yêu thích | `wishlists` | Có |
| FR-11 | Quản lý sổ địa chỉ của mình | `user-addresses` | Có |
| FR-12 | Chỉ admin được sửa danh mục và sản phẩm | nhiều module | Có |
| FR-13 | Thanh toán chuyển khoản qua SePay | `payments` | Có, chưa thử với SePay thật |
| FR-14 | Đánh giá sản phẩm đã mua | `reviews` | Có |

| Mã | Yêu cầu phi chức năng | Trạng thái |
|---|---|---|
| NFR-01 | Mật khẩu lưu dạng băm bcrypt | Có |
| NFR-02 | Kho không bao giờ âm, kể cả khi nhiều người mua cùng lúc | Có |
| NFR-03 | Người dùng chỉ xem và sửa dữ liệu của chính mình | Có |
| NFR-04 | Không in mật khẩu ra console | Có |

### 2.2. Use case

```mermaid
flowchart LR
  guest([Khách vãng lai])
  customer([Khách hàng])
  admin([Quản trị viên])

  guest --> browse[Xem và tìm áo]
  guest --> register[Đăng ký, đăng nhập]
  customer --> browse
  customer --> cart[Quản lý giỏ hàng]
  customer --> order[Đặt hàng, hủy đơn]
  customer --> wish[Lưu yêu thích]
  admin --> catalog[Quản lý sản phẩm và kho]
  admin --> process[Xử lý đơn hàng]
```

**Kịch bản chi tiết của use case quan trọng nhất: đặt hàng**

- **Người thực hiện:** khách hàng đã đăng nhập.
- **Điều kiện trước:** giỏ có hàng, có ít nhất một địa chỉ.
- **Luồng chính:**
  1. Khách chọn địa chỉ và cách thanh toán.
  2. Hệ thống kiểm tra từng món còn bán và đủ hàng.
  3. Hệ thống trừ kho, tính tiền, tạo đơn, xóa món đã mua khỏi giỏ.
  4. Hệ thống trả về mã đơn.
- **Luồng lỗi:**
  - Địa chỉ không phải của khách: báo không tìm thấy (404).
  - Món hết hàng: báo rõ món nào (409), không trừ kho món khác.

Luồng lỗi thường dài hơn luồng chính. Đó là phần người mới hay quên, cũng là phần giá trị nhất của phân tích.

### 2.3. User story

Mẫu câu: *Là **[ai]**, tôi muốn **[làm gì]** để **[được gì]**.* Kèm **tiêu chí chấp nhận**, tức là cách biết đã làm xong.

**US-01.** Là khách hàng, tôi muốn in tên và số lên áo để có chiếc áo của riêng mình.
- Tên và số không bắt buộc.
- Hai áo cùng size nhưng khác tên in nằm ở hai dòng trong giỏ.

**US-02.** Là khách hàng, tôi muốn hủy đơn vừa đặt để sửa khi chọn nhầm.
- Chỉ hủy được khi đơn đang `PENDING` và chưa trả tiền.
- Hủy xong, hàng quay lại kho.

**US-03.** Là quản trị viên, tôi muốn điều chỉnh tồn kho để số liệu khớp với hàng thật.
- Nhập số âm để giảm, số dương để tăng.
- Không giảm được xuống dưới 0.

### 2.4. Business workflow

**Vòng đời đơn hàng.** Sơ đồ này khớp với `backend/src/modules/orders/transitions/order-status.transitions.ts`.

```mermaid
stateDiagram-v2
  [*] --> PENDING: khách đặt hàng
  PENDING --> CONFIRMED: admin xác nhận
  PENDING --> CANCELLED: khách hoặc admin hủy
  CONFIRMED --> PROCESSING
  CONFIRMED --> CANCELLED
  PROCESSING --> SHIPPED
  PROCESSING --> CANCELLED
  SHIPPED --> DELIVERED
  SHIPPED --> RETURNED
  DELIVERED --> RETURNED
  CANCELLED --> [*]
  RETURNED --> [*]
```

Đơn không được nhảy cóc. Ví dụ `PENDING` sang `DELIVERED` bị từ chối, vì đơn chưa ai xác nhận thì không thể đã giao.

**Thanh toán SePay** (code ở `modules/payments`):

```mermaid
sequenceDiagram
  participant K as Khách
  participant W as Website
  participant B as Backend
  participant S as SePay
  K->>W: Đặt hàng, chọn chuyển khoản
  W->>B: POST /orders
  B-->>W: Mã thanh toán và mã QR
  K->>S: Chuyển khoản với nội dung là mã thanh toán
  S->>B: Webhook báo có tiền
  B->>B: Kiểm tra chữ ký, mã, số tiền, giao dịch trùng
  B->>B: Đánh dấu đã thanh toán
```

**Quy tắc vàng:** backend chỉ tin webhook đã xác minh, không tin frontend. Bất kỳ ai cũng có thể mở công cụ của trình duyệt và gửi request "tôi đã trả tiền".

## 3. Vì sao làm theo cách này

- **Vì sao mã số hóa yêu cầu?** Để nói "FR-12 chưa xong" thay vì "cái phần phân quyền gì đó".
- **Vì sao vẽ vòng đời đơn trước khi code?** Sơ đồ chuyển gần như nguyên vẹn thành hằng số `ALLOWED_TRANSITIONS`. Code chỉ cần tra bảng thay vì viết hàng chục `if`.
- **Vì sao đơn hàng sao chép tên, giá, địa chỉ?** Đơn là chứng từ. Tháng sau áo tăng giá thì đơn cũ vẫn phải giữ giá cũ. Kỹ thuật này gọi là **snapshot**.

## 4. Lỗi người mới hay gặp

- Chỉ viết luồng thành công.
- Viết user story theo góc nhìn lập trình viên: "là hệ thống, tôi muốn lưu vào bảng orders".
- Viết xong rồi không cập nhật. Tài liệu sai còn hại hơn không có.

## 5. Tự kiểm tra

1. Đơn `SHIPPED` có hủy được không? Vì sao?
2. Khách đổi địa chỉ trong hồ sơ thì đơn cũ có đổi theo không?
3. Tự viết user story và tiêu chí chấp nhận cho FR-14 (đánh giá).

<details>
<summary>Gợi ý trả lời</summary>

1. Không. Hàng đã trên đường, chỉ có thể `DELIVERED` hoặc `RETURNED`.
2. Không, vì đơn lưu bản sao địa chỉ lúc đặt.
3. Là khách đã mua, tôi muốn chấm điểm áo để người sau tham khảo. Tiêu chí: điểm 1–5, chỉ đánh giá được khi đơn đã `DELIVERED`, mỗi món một lần.

</details>

Tiếp theo: [Giai đoạn 3](03-ui-ux.md) biến các luồng này thành màn hình.
