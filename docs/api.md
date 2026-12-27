# API của KickOff Store

Địa chỉ gốc ở máy: `http://localhost:3000/v1/api`. Thử trực tiếp và xem từng trường: <http://localhost:3000/docs>.

## Quy ước chung

Thành công:

```json
{ "status": true, "code": 200, "message": "...", "data": {} }
```

Lỗi (`errors` chỉ có khi dữ liệu nhập sai):

```json
{ "status": false, "code": 400, "message": "Failed", "errors": { "email": ["email must be an email"] } }
```

- API cần đăng nhập: gửi header `Authorization: Bearer <accessToken>`.
- `id` là chuỗi, tiền là số VND.
- Danh sách có trang nhận `page`, `limit`, trả `{ items, total, ... }`.

| Mã | Nghĩa |
|---|---|
| 400 | Dữ liệu sai hoặc trái quy tắc |
| 401 | Chưa đăng nhập hoặc hết phiên |
| 403 | Không đủ quyền |
| 404 | Không có, hoặc không phải của bạn |
| 409 | Trùng, đang được dùng, hoặc hết hàng |

Quyền: **—** ai cũng gọi được, **Khách** cần đăng nhập, **Admin** cần quyền admin.

## Tài khoản

| API | Quyền | Việc |
|---|---|---|
| `POST /users` | — | Đăng ký `{ fullName, email, password }`, gửi thư có link xác nhận |
| `POST /users/verify-email` | — | `{ token }` lấy từ link trong thư |
| `POST /users/me/resend-verification` | Khách | Gửi lại thư xác nhận. Cách nhau 1 phút, 5 lần mỗi ngày |
| `POST /auth/login` | — | Trả `accessToken`, `csrfToken`, đặt cookie |
| `POST /auth/google` | — | `{ credential }`, trả về như `/auth/login` |
| `POST /auth/refresh` | Cookie và header `x-csrf-token` | Xin token mới |
| `POST /auth/logout` | Khách | Thu hồi phiên |
| `POST /auth/forgot-password` | — | Gửi mail `{ email }` |
| `POST /auth/reset-password` | — | `{ token, newPassword }` |
| `GET`, `PATCH /users/me` | Khách | Xem, sửa hồ sơ |
| `GET /users/all`, `GET`, `PUT /users/:id` | Admin | Quản lý tài khoản |
| `GET`, `POST /user-addresses` | Khách | Địa chỉ của tôi |
| `PATCH`, `DELETE /user-addresses/:id` | Khách | Sửa, xóa địa chỉ |

## Sản phẩm

| API | Quyền | Việc |
|---|---|---|
| `GET /products` | — | Áo đang bán, kèm `variants` và `imageUrls` |
| `GET /products/:id`, `/products/slug/:slug` | — | Một áo |
| `GET /products/admin`, `/products/admin/:id` | Admin | Kể cả áo đang ẩn |
| `POST /products`, `PATCH`, `DELETE /products/:id` | Admin | Quản lý áo |
| `GET /product-variants/products/:id/variants` | — | Size, giá |
| `GET /product-variants/admin/products/:id/variants` | Admin | Kèm số tồn kho |
| `POST /product-variants/products/:id/variants` | Admin | Thêm size |
| `PATCH`, `DELETE /product-variants/:id` | Admin | Sửa, xóa size |
| `PATCH /product-variants/:id/stock` | Admin | `{ delta }`: cộng hoặc trừ kho |
| `GET /product-images/products/:id/images` | — | Ảnh của áo |
| `POST /media-assets/products` | Admin | Tải file, form-data, trường `images` |
| `POST /product-images/products/:id/images` | Admin | Gắn ảnh `{ mediaAssetId, isPrimary }` |
| `PATCH`, `DELETE /product-images/:id` | Admin | Đổi ảnh chính, gỡ ảnh |

`/teams`, `/seasons`, `/competitions`, `/kit-designs`: xem thì ai cũng được, `POST`, `PATCH`, `DELETE` cần Admin.

## Mua hàng

| API | Quyền | Việc |
|---|---|---|
| `GET`, `DELETE /carts/me` | Khách | Xem, xóa giỏ |
| `POST /carts/me/items` | Khách | `{ productVariantId, quantity, customName?, customNumber?, customDesignId? }`. Áo `CUSTOM` bắt buộc có `customDesignId` |
| `PATCH`, `DELETE /carts/me/items/:itemId` | Khách | Đổi số lượng, bỏ món |
| `GET /wishlists/me`, `POST`, `DELETE /wishlists/me/:productId` | Khách | Yêu thích |
| `POST /orders` | Khách đã xác nhận email | `{ addressId, paymentMethod: COD hoặc BANK_TRANSFER, customerNote?, couponCode? }`. Header `Idempotency-Key` (không bắt buộc): gửi lại cùng mã thì nhận lại đơn cũ |
| `GET /coupons/available` | Khách | Các mã đang bật, còn hạn, còn lượt và khách chưa dùng |
| `POST /coupons/check` | Khách | `{ code, subtotal }`: xem trước số tiền giảm |
| `GET`, `POST /custom-designs`, `PATCH`, `DELETE /custom-designs/:id` | Khách | Thiết kế áo của tôi |
| `GET /orders`, `/orders/:id` | Khách | Đơn của tôi |
| `PATCH /orders/:id/cancel` | Khách | Hủy khi đơn còn `PENDING` |
| `POST /payments/orders/:orderId` | Khách | Lấy mã QR chuyển khoản và hạn trả tiền `payBefore`. Quá 24 giờ thì đơn tự hủy |
| `GET /reviews/products/:productId` | — | Đánh giá |
| `POST /reviews` | Khách | `{ orderItemId, rating, comment }`, đơn phải `DELIVERED` |

## Quản trị

| API | Việc |
|---|---|
| `GET /dashboard` | Doanh thu, số đơn, áo sắp hết |
| `GET /orders/admin`, `/orders/admin/:id` | Mọi đơn, lọc `status`, `paymentStatus`, `keyword` |
| `PATCH /orders/admin/:id/status` | `{ status }` |
| `PATCH /orders/admin/:id/payment-status` | `{ paymentStatus }` |
| `GET`, `POST /coupons` | Xem, tạo mã giảm giá |
| `PATCH /coupons/:id` | `{ isActive }`: bật, tắt mã |
| `GET /payments/admin/transactions` | 100 giao dịch gần nhất |
| `PATCH /reviews/:id/status` | Ẩn, hiện đánh giá |

`POST /payments/webhooks/sepay` chỉ dành cho SePay, xác thực bằng `Authorization: Apikey <SEPAY_API_KEY>`.
