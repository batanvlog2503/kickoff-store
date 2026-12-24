# Giai đoạn 8: Kiểm thử

## 1. Giai đoạn này là gì, vì sao cần

Test là **code dùng để kiểm tra code**. Bấm thử bằng tay cũng là kiểm tra, nhưng sửa một chỗ thì phải bấm lại từ đầu, và bạn sẽ quên. Test chạy lại toàn bộ trong vài giây.

Lợi ích lớn nhất không phải tìm lỗi hôm nay, mà là **dám sửa code ngày mai**.

### Các loại test

| Loại | Kiểm tra gì | Nhanh | Trong dự án |
|---|---|---|---|
| Unit | Một hàm, một class, tách khỏi mọi thứ khác | Rất nhanh | `src/**/*.spec.ts` |
| Integration | Nhiều phần phối hợp: service với database | Vừa | Gộp trong `test/` |
| E2E | Cả hệ thống qua HTTP như client thật | Chậm hơn | `test/*.e2e-spec.ts` |

E2E ở đây đi qua đủ guard, pipe, controller, service và PostgreSQL thật, nên cũng kiểm tra luôn phần integration.

## 2. Áp dụng vào KickOff Store

```bash
cd backend
npm test            # unit, không cần gì đang chạy
npm run test:e2e    # cần Redis đang chạy
```

### 2.1. Unit test

| File | Bảo vệ điều gì |
|---|---|
| `pipes/validation.pipe.spec.ts` | Không ai tự phong admin bằng field lạ |
| `guard/sepay.guard.spec.ts` | Không giả được thông báo nhận tiền |
| `orders/transitions/*.spec.ts` | Đơn không nhảy cóc trạng thái |
| `coupons/calculate-discount.spec.ts` | Tính đúng tiền giảm, từ chối mã hết hạn |
| `common/utils/*.spec.ts` | Nhận đúng mã lỗi PostgreSQL, tạo đúng link Redis |
| `common/transformers/*.spec.ts` | Giá `0` không bị biến thành `null` |

Mỗi test có ba bước **chuẩn bị, chạy, so sánh**:

```ts
it('số 0 vẫn là 0, không bị thành null', () => {
  expect(decimalTransformer.from('0.00')).toBe(0);
});
```

Tên test là một câu nói về **hành vi**. Test hỏng, đọc tên là biết hỏng cái gì.

### 2.2. E2E test

`test/start-app.ts` chạy một lần trước mọi test:

1. Bật **PGlite**: PostgreSQL thật, thu nhỏ để chạy trong Node.js, dữ liệu nằm trong RAM.
2. Chạy backend đã build, trỏ vào database đó.
3. Test xong thì tắt cả hai.

Vì vậy test **không đụng tới Supabase**, không gửi mail thật, và dùng ngăn số 15 của Redis thay vì ngăn 0 bạn dùng khi code.

| File | Kiểm tra |
|---|---|
| `security.e2e-spec.ts` | 401 và 403, xem đơn của người khác, SQL injection, token sau khi đăng xuất, refresh token |
| `orders.e2e-spec.ts` | Tính tiền, trừ kho, hoàn kho, hai người mua áo cuối cùng, webhook |
| `coupons-designs.e2e-spec.ts` | Mã giảm giá, lượt dùng cuối cùng, áo thiết kế riêng, giới hạn đăng nhập |
| `upload.e2e-spec.ts` | Tải ảnh, từ chối file không phải ảnh |

Test đáng đọc nhất là **"còn 1 áo, hai khách mua cùng lúc"**. Bấm tay không thể thử được. Nó chứng minh câu `UPDATE ... WHERE stock_quantity >= :qty` làm đúng việc.

### 2.3. Lỗi tìm được trong giai đoạn này

| Lỗi | Hậu quả | Đã sửa ở |
|---|---|---|
| Email sai trả 404, mật khẩu sai trả 401 | Dò được email nào có tài khoản | `auth.service.ts` |
| Quên mật khẩu báo "không có email" | Như trên | `password-reset.service.ts` |
| `Promise.all([ds.map(...)])` thừa một cặp `[]` | Đổi mật khẩu báo xong trước khi phiên cũ bị thu hồi | `revokeAllSessions` |
| API ảnh không bọc `ApiResponse` | Admin không thêm được ảnh | `media-assets.controller.ts` |

### 2.4. Danh sách kiểm tra bảo mật

- [x] Route ghi dữ liệu đều có guard
- [x] Không tin `role`, `price`, `userId` từ client
- [x] Tìm dữ liệu cá nhân theo cả `id` lẫn `userId`
- [x] Mật khẩu băm bằng bcrypt, không trả về, không in ra log
- [x] SQL có tham số, không ghép chuỗi
- [x] Webhook có mã bí mật
- [x] Giới hạn số lần đăng nhập: 10 lần một phút cho mỗi IP và email

## 3. Vì sao làm theo cách này

- **Vì sao xóa 30 file spec cũ?** Lệnh `nest g` tạo ra chúng, mỗi file chỉ có "should be defined" và đều chạy lỗi. Test luôn đỏ thì không ai nhìn nữa.
- **Vì sao không test mọi hàm?** Ưu tiên chỗ sai là mất tiền hoặc lộ dữ liệu: đơn hàng, thanh toán, phân quyền.
- **Vì sao không mock database trong E2E?** Mock chỉ trả đúng điều bạn nghĩ. Lỗi khóa dòng, trùng `UNIQUE` chỉ có ở database thật.

## 4. Lỗi người mới hay gặp

- Quên `await` trước lời gọi API: test luôn xanh vì chưa kịp kiểm tra gì.
- Test này dựa vào dữ liệu của test kia: chạy riêng thì hỏng. Mỗi test ở đây tự tạo áo và tài khoản của mình.
- Chưa thấy test **đỏ** bao giờ. Hãy cố tình sửa sai code một lần, xem test có bắt được không.

## 5. Tự kiểm tra

1. Đổi `FREE_SHIPPING_FROM` thành 100.000 rồi chạy `npm run test:e2e`. Test nào đỏ? Sửa lại.
2. Viết unit test: `null` và `undefined` đi qua `decimalTransformer.from`.
3. Viết E2E test: khách không thêm được 11 áo vào một dòng giỏ hàng.

<details>
<summary>Gợi ý câu 3</summary>

Tạo áo có kho 20, gọi `POST /carts/me/items` với `quantity: 11`, rồi `expect(result.status).toBe(400)`.

</details>

Tiếp theo: [giai đoạn 9, triển khai](09-deployment.md).
