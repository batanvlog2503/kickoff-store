# Giai đoạn 6: Phát triển

## 1. Giai đoạn này là gì, vì sao cần

Biến thiết kế thành code, **từng module một**, theo thứ tự nghiệp vụ. Thứ tự đến từ câu hỏi: *module này cần gì có trước?*

```mermaid
flowchart LR
  U[users, auth] --> C[teams, seasons, competitions]
  C --> K[kit-designs] --> P[products] --> V[variants, images]
  V --> G[carts] --> O[orders]
  U --> A[user-addresses] --> O
  O --> PM[payments]
  O --> RV[reviews]
```

Không thể làm đơn hàng trước giỏ hàng, vì đơn được tạo từ giỏ.

### Các bước làm một module

1. **Entity**: bảng có cột gì, ràng buộc gì.
2. **DTO**: client được gửi gì, nhận lại gì.
3. **Service**: quy tắc nghiệp vụ.
4. **Controller**: đường dẫn, quyền.
5. **Module**: nối lại, thêm vào `app.module.ts`.
6. **Thử**: cả trường hợp đúng lẫn sai.

## 2. Những gì đã làm trong giai đoạn này

### 2.1. Phân quyền (FR-12, NFR-03)

Trước đó, người lạ có thể xóa sản phẩm mà không cần đăng nhập. Giờ mỗi route thuộc một trong ba loại:

| Loại | Khai báo | Ví dụ |
|---|---|---|
| Công khai | Không có guard | `GET /products` |
| Cần đăng nhập | `@UseGuards(JwtAuthGuard)` | `GET /user-addresses` |
| Chỉ admin | `@UseGuards(JwtAuthGuard, RolesGuard)` và `@Roles(UserRole.ADMIN)` | `POST /products` |

Guard chạy từ trái sang phải: `JwtAuthGuard` xác định *bạn là ai* rồi `RolesGuard` mới xét *bạn được làm gì*. Đảo thứ tự thì `RolesGuard` không có `req.user` để đọc.

### 2.2. Lỗ hổng tự phong admin

Đây là lỗi thật từng có trong dự án, rất đáng học.

```ts
this.userRepository.create({ ...dto, email, passwordHash })
```

DTO không có trường `role`, nhưng kiểu TypeScript **biến mất khi chạy**. Client gửi thêm `"role": "ADMIN"` thì `...dto` chép luôn vào entity. Lỗi này tên là **mass assignment**.

Cách sửa nằm ở `src/pipes/validation.pipe.ts`: bỏ mọi trường không khai báo trong DTO. Sửa ở pipe thì mọi route đều được bảo vệ, kể cả module viết sau này.

> **Hệ quả cần nhớ:** trường trong DTO mà quên gắn decorator (`@IsString()`, `@IsOptional()`...) sẽ bị bỏ mất. Thấy dữ liệu gửi lên mà service không nhận được thì kiểm tra chỗ này trước.

### 2.3. Không in mật khẩu ra console

`auth.service.ts` từng in mật khẩu khi đăng nhập. Log thường được lưu và nhiều người đọc được, nên coi như lộ mật khẩu. Các dòng đó đã được xóa. Cần debug thì in `email` hoặc `user.id`, không in mật khẩu hay token.

### 2.4. Sổ địa chỉ

`userId` luôn lấy từ token, không lấy từ URL. Hàm `getMine` tìm theo **cả** `id` lẫn `userId`:

```ts
manager.findOne(UserAddress, { where: { id, userId } })
```

Nếu chỉ tìm theo `id`, khách đổi số trên URL là sửa được địa chỉ người khác. Lỗi này tên là **IDOR**.

### 2.5. Thanh toán chuyển khoản

| File | Việc |
|---|---|
| `entities/payment.entity.ts` | Khoản cần trả của một đơn |
| `entities/payment-transaction.entity.ts` | Nhật ký giao dịch SePay gửi tới |
| `guard/sepay.guard.ts` | Xác minh người gửi là SePay |
| `modules/payments/payments.service.ts` | Đối chiếu tiền với đơn |

**Webhook** là chiều ngược của API thông thường: dịch vụ khác chủ động gọi bạn khi có sự kiện.

| Tình huống | Xử lý |
|---|---|
| Sai mã bí mật | 401, không đọc gì thêm |
| Tiền ra | Ghi lại, bỏ qua |
| Không có mã đơn, thiếu hoặc thừa tiền | Ghi lại, chờ admin xem |
| Đơn đã hủy hoặc đã trả | Ghi lại, chờ admin xem |
| Đúng mã, đúng số tiền | Đơn thành `PAID` |
| SePay gửi lại lần nữa | `UNIQUE` chặn, vẫn trả thành công |

Vì sao gửi trùng vẫn trả thành công? Vì nếu báo lỗi, SePay tưởng bạn chưa nhận được và tiếp tục gửi lại.

**Có hai cách để web biết tiền đã vào.** Cả hai đều đi qua `saveTransfer`, nên cùng một khoản chỉ được tính một lần.

| Cách | Hoạt động | Cần gì |
|---|---|---|
| Web tự hỏi SePay (mặc định) | `sepay-sync.service.ts` hỏi khi khách đang mở trang chuyển khoản, và mỗi phút một lần | `SEPAY_API_TOKEN`, chạy được trên `localhost` |
| Webhook (không bắt buộc) | SePay tự gọi vào web | `SEPAY_API_KEY` và địa chỉ công khai `https://<backend>/v1/api/payments/webhooks/sepay` |

**Để nhận tiền thật:**
1. Đăng ký tài khoản SePay và liên kết ngân hàng.
2. Tạo token ở https://my.sepay.vn/companyapi.
3. Điền `BANK_NAME`, `BANK_ACCOUNT_NUMBER`, `SEPAY_API_TOKEN` vào `.env` rồi chạy lại backend.

Muốn thử bằng tiền giả: bật Test mode trên SePay, tạo token trong đó và thêm `SEPAY_API_URL=https://userapi-sandbox.sepay.vn/v2`.

### 2.6. Đánh giá

Ba điều kiện: món hàng thuộc đơn của bạn, đơn đã `DELIVERED`, và chưa đánh giá món đó. Điều kiện cuối do `UNIQUE (order_item_id)` bảo đảm, nên bấm gửi hai lần cũng chỉ có một đánh giá.

### 2.7. Thống kê cho admin

`modules/dashboard` viết SQL trực tiếp, vì cộng dồn hàng nghìn đơn là việc database làm nhanh hơn nhiều so với tải hết về rồi cộng bằng JavaScript. Doanh thu chỉ tính đơn đã `PAID`.

### 2.8. Mã giảm giá

`modules/coupons`. Khách bấm APPLY thì gọi `POST /coupons/check`, chỉ để **xem trước**. Lúc đặt hàng, `OrdersService` gọi `CouponsService.use` và tính lại từ đầu:

1. Tìm mã, kiểm tra còn bật, còn hạn, còn lượt, đủ tiền tối thiểu (`calculate-discount.ts`).
2. Kiểm tra khách chưa dùng mã này. Đơn đã hủy thì không tính.
3. Cộng lượt dùng bằng một câu `UPDATE ... WHERE used_count < usage_limit`, giống cách trừ kho.

Ba bước nằm trong transaction của việc đặt hàng, nên đặt hàng lỗi thì không mất lượt. Hủy đơn thì trả lại lượt. Mức giảm luôn nhỏ hơn tiền hàng, vì đơn 0đ không chuyển khoản được.

### 2.9. Áo thiết kế riêng

`modules/custom-designs` lưu họa tiết, ba màu, tên và số. **Không lưu ảnh**: từ các thông tin đó, React vẽ lại được áo bất cứ lúc nào.

| Chỗ | Lưu gì | Khách sửa thiết kế thì |
|---|---|---|
| Giỏ hàng | `custom_design_id` | Giỏ đổi theo |
| Đơn hàng | Bản sao trong `order_items.design` | Đơn giữ nguyên |

Giá và tồn kho lấy từ sản phẩm "Áo thiết kế riêng" (phiên bản `CUSTOM`), do `npm run seed` tạo. Đổi giá ở trang admin như áo thường.

So với `database.txt`: bỏ `base_product_id`, `preview_asset_id`, `status` vì chưa dùng tới, và thay `options_json` bằng các cột riêng để database kiểm tra được.

### 2.10. Giới hạn đăng nhập

`guard/login-throttler.guard.ts`: mỗi cặp IP và email được thử 10 lần một phút, quá thì nhận lỗi 429. Bộ đếm nằm trong RAM của backend, nên chạy nhiều máy chủ thì phải chuyển nó sang Redis.

### 2.11. Đăng nhập bằng Google

1. Khách bấm nút Google (`GoogleButton.tsx`) và chọn tài khoản. Google trả cho trình duyệt một mã gọi là **ID token**.
2. Trình duyệt gửi mã đó tới `POST /auth/google`.
3. `google-auth.service.ts` kiểm tra mã: đúng chữ ký của Google, còn hạn, cấp cho đúng `GOOGLE_CLIENT_ID`, email đã xác minh.
4. Tìm tài khoản theo `google_id`, rồi theo email, chưa có thì tạo khách mới.
5. Tạo phiên như đăng nhập thường (`openSession` trong `auth.service.ts`).

Cách này không cần Client Secret.

**Tài khoản mật khẩu có cùng email:** lần đầu vào bằng Google thì mật khẩu cũ bị xóa và mọi thiết bị bị đăng xuất. Đăng ký xong là đăng nhập được, chưa cần xác nhận email, nên người lạ có thể đã đăng ký trước bằng email của người khác. Giữ mật khẩu cũ thì họ vào chung tài khoản được. Muốn có lại mật khẩu thì dùng "Quên mật khẩu".

### 2.12. Thư báo tài khoản

Đăng ký thì gửi thư có link xác nhận email (tài khoản Google thì gửi thư chào mừng), mỗi lần đăng nhập thì gửi thư báo thời gian và thiết bị. Thư đi qua hàng đợi `emails`, nên máy chủ mail chậm hay lỗi cũng không làm hỏng việc đăng nhập.

### 2.13. Chống đặt trùng đơn

Trang thanh toán gửi kèm header `Idempotency-Key`. Bấm lại vì mạng đứt thì khách nhận lại đúng đơn đã tạo. Giải thích đầy đủ: [HUONG-DAN-BACKEND.md, mục 8](../HUONG-DAN-BACKEND.md#8-idempotency-key-chống-đặt-trùng).

### 2.14. Xác nhận email

Khách mới phải bấm link trong thư rồi mới đặt hàng được. Đăng nhập và xem áo thì không cần. Giải thích: [HUONG-DAN-BACKEND.md, mục 4](../HUONG-DAN-BACKEND.md#xác-nhận-email).

### 2.15. Thư về đơn hàng

Khách nhận thư khi đặt đơn, khi cửa hàng nhận được tiền và khi đơn bị hủy. Giải thích: [HUONG-DAN-BACKEND.md, mục 14](../HUONG-DAN-BACKEND.md#thư-về-đơn-hàng).

### 2.16. Migration

Bảng trong database chỉ thay đổi bằng các file trong `src/migrations`. Giải thích: [HUONG-DAN-BACKEND.md, mục 15](../HUONG-DAN-BACKEND.md#15-migration-sửa-bảng-trong-database).

## 3. Vì sao làm theo cách này

- **Vì sao chặn trùng bằng `UNIQUE` thay vì kiểm tra trước?** Hai request tới cùng lúc đều kiểm tra thấy "chưa có", rồi cả hai cùng thêm. Chỉ database chặn được chắc chắn.
- **Vì sao không tự xác nhận khi khách chuyển thừa?** Thừa tiền thì phải hoàn lại. Đó là việc cần người quyết định.
- **Vì sao chưa cấu hình `SEPAY_API_KEY` thì chặn hết?** Mặc định phải là đóng. Quên cấu hình thì hỏng tính năng, vẫn tốt hơn để ai cũng báo "đã trả tiền" được.

## 4. Đã kiểm tra thế nào

Chạy backend với một PostgreSQL tạm và gọi API như khách thật, gồm: chưa đăng nhập, khách thường vào chỗ của admin, đăng ký kèm `role: ADMIN`, sửa địa chỉ người khác, webhook sai mã, thiếu tiền, và ba webhook giống nhau tới cùng lúc. Tất cả đều cho kết quả đúng.

Các bài kiểm tra này được viết thành test chính thức ở [giai đoạn 8](08-testing.md).

## 5. Tự kiểm tra

1. Vì sao `POST /coupons/check` nhận `subtotal` từ client mà vẫn an toàn?
2. Vì sao `@Get('me')` phải đứng trước `@Get(':id')`?
3. Tắt `UNIQUE` ở `payment_transactions.reference` thì chuyện gì có thể xảy ra?

<details>
<summary>Gợi ý trả lời</summary>

1. Số đó chỉ dùng để xem trước. Lúc đặt hàng, backend tự tính lại từ giỏ trong database.
2. NestJS xét từ trên xuống. `:id` khớp mọi chữ, kể cả `me`.
3. Một giao dịch bị ghi nhiều lần, sổ sách sai số tiền đã nhận.

</details>

Tiếp theo: [giai đoạn 7, nối frontend với backend](07-integration.md).
