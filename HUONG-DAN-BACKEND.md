# Hướng dẫn đọc code backend

File này trả lời bốn câu cho từng chức năng: **làm gì, nằm ở file nào, xử lý theo thứ tự nào, vì sao viết như vậy**.

Đọc cùng: [HUONG-DAN-FRONTEND.md](HUONG-DAN-FRONTEND.md) (giao diện), [HUONG-DAN-CHAY.md](HUONG-DAN-CHAY.md) (cách chạy), [docs/api.md](docs/api.md) (danh sách API).

Đường dẫn bên dưới tính từ `backend/src/`.

**Mục lục**

1. [Dùng công nghệ gì](#1-dùng-công-nghệ-gì)
2. [Một request đi qua những đâu](#2-một-request-đi-qua-những-đâu)
3. [Bảng tra: chức năng nào ở file nào](#3-bảng-tra-chức-năng-nào-ở-file-nào)
4. [Đăng ký, đăng nhập](#4-đăng-ký-đăng-nhập)
5. [Sản phẩm, kho, ảnh](#5-sản-phẩm-kho-ảnh)
6. [Giỏ hàng](#6-giỏ-hàng)
7. [Đặt hàng](#7-đặt-hàng)
8. [Idempotency key: chống đặt trùng](#8-idempotency-key-chống-đặt-trùng)
9. [Trạng thái đơn, hủy đơn](#9-trạng-thái-đơn-hủy-đơn)
10. [Thanh toán chuyển khoản](#10-thanh-toán-chuyển-khoản)
11. [Mã giảm giá](#11-mã-giảm-giá)
12. [Áo tự thiết kế, đánh giá, yêu thích, địa chỉ](#12-áo-tự-thiết-kế-đánh-giá-yêu-thích-địa-chỉ)
13. [Thống kê cho admin](#13-thống-kê-cho-admin)
14. [Gửi email](#14-gửi-email)
15. [Những quy tắc lặp lại khắp code](#15-những-quy-tắc-lặp-lại-khắp-code)
16. [Chỗ còn thiếu](#16-chỗ-còn-thiếu)
17. [Nên đọc code theo thứ tự nào](#17-nên-đọc-code-theo-thứ-tự-nào)

## 1. Dùng công nghệ gì

| Công nghệ | Dùng để | Vì sao |
|---|---|---|
| NestJS | Khung của backend | Chia sẵn controller, service, module nên biết code nào để ở đâu |
| TypeORM | Đọc, ghi database bằng class | Ít phải viết SQL, có sẵn transaction và khóa dòng |
| PostgreSQL (Supabase) | Lưu dữ liệu lâu dài | Đơn hàng cần ràng buộc chặt và transaction |
| Redis | Phiên đăng nhập, hàng đợi mail, danh sách áo lưu sẵn | Đọc rất nhanh, tự xóa khi hết hạn |
| Passport, JWT | Xác định ai đang gọi API | Cách làm phổ biến với NestJS |
| bcrypt | Băm mật khẩu | Lộ database cũng không đọc ra mật khẩu |
| class-validator | Kiểm tra dữ liệu gửi lên | Ghi luật ngay trên DTO, không viết `if` lặp lại |
| class-transformer | Chọn trường trả về | Chỉ trường có `@Expose()` mới ra ngoài |
| Bull, nodemailer | Gửi mail ở phía sau | Khách không phải chờ máy chủ mail |
| multer, image-size | Nhận file ảnh, đọc kích thước | |
| google-auth-library | Kiểm tra mã đăng nhập Google | Không tự viết phần kiểm tra chữ ký |

## 2. Một request đi qua những đâu

Ví dụ khách bấm đặt hàng, `POST /v1/api/orders`:

```mermaid
flowchart LR
  A[Request] --> B[JwtAuthGuard<br/>đăng nhập chưa?]
  B --> C[RolesGuard<br/>đủ quyền chưa?]
  C --> D[ValidationPipe<br/>dữ liệu đúng chưa?]
  D --> E[Controller]
  E --> F[Service<br/>xử lý nghiệp vụ]
  F --> G[(PostgreSQL)]
  F --> H[DTO<br/>lọc trường trả về]
  H --> I[ApiResponse]
```

Bước nào báo lỗi thì dừng ở đó, và `AllExceptionsFilter` đổi lỗi thành JSON. `RolesGuard` chỉ có ở route của admin.

| Bước | File | Việc |
|---|---|---|
| Khởi động | `main.ts` | Bật pipe, filter, CORS, cookie, thư mục ảnh, Swagger |
| Gom module | `app.module.ts` | Kết nối PostgreSQL, Redis, khai báo mọi module |
| Guard | `guard/jwt-auth.guard.ts`, `strategy/jwt.strategy.ts` | Kiểm tra token và phiên trong Redis |
| Guard | `guard/role.guard.ts`, `decorators/roles.decorators.ts` | `@Roles(UserRole.ADMIN)` |
| Pipe | `pipes/validation.pipe.ts` | Kiểm tra DTO, bỏ trường lạ |
| Filter | `exceptions/http-exception.filter.ts` | Mọi lỗi ra cùng một khuôn |
| Khuôn trả lời | `common/api-response.ts` | `ApiResponse.ok(...)`, `ApiResponse.message(...)` |

**Vì sao chia controller và service?** Controller chỉ lo HTTP: nhận gì, trả gì. Service lo nghiệp vụ. Nhờ vậy service dùng lại được: `OrdersService` gọi `CouponsService` mà không cần gọi qua mạng.

**Vì sao pipe tự viết?** Để lỗi có dạng `{ email: ['...'] }`, giao diện biết hiện dưới ô nào. Pipe còn bỏ trường không có trong DTO. Không có bước đó thì ai cũng tự làm admin được bằng cách gửi thêm `role: 'ADMIN'` lúc đăng ký.

**Mỗi module có cùng cấu trúc:**

```
modules/coupons/
  coupons.module.ts       khai báo module cần gì, cho ai dùng
  coupons.controller.ts   các đường dẫn API
  coupons.service.ts      xử lý nghiệp vụ
  calculate-discount.ts   phép tính tách riêng để dễ test
  dto/                    dữ liệu vào và ra
  enums/                  các giá trị cố định
```

Entity (hình dạng của bảng) nằm chung ở `entities/`, vì nhiều module cùng dùng một bảng.

## 3. Bảng tra: chức năng nào ở file nào

| Chức năng | File chính | Hàm |
|---|---|---|
| Đăng ký | `modules/users/users.service.ts` | `create` |
| Xác nhận email | `modules/users/email-verification.service.ts`, `guard/verified-email.guard.ts` | `sendLink`, `verify`, `resend` |
| Đăng nhập | `modules/auth/auth.service.ts` | `authenticate` |
| Đăng nhập Google | `modules/auth/google-auth.service.ts` | `getProfile`, `findOrCreateUser` |
| Làm mới token | `modules/auth/auth.service.ts` | `refreshToken` |
| Đăng xuất | `modules/auth/auth.service.ts` | `logout` |
| Quên, đặt lại mật khẩu | `modules/auth/password-reset.service.ts` | `forgotPassword`, `resetPassword` |
| Danh sách, chi tiết áo | `modules/products/products.service.ts` | `findAll`, `findOne` |
| Lưu sẵn danh sách áo | `modules/products/product-cache.ts` | `readProductCache`, `clearProductCache` |
| Size, giá, kho | `modules/product-variants/product-variants.service.ts` | `create`, `adjustStock` |
| Tải ảnh lên | `modules/media-assets/media-assets.service.ts` | `createMany` |
| Gắn ảnh vào áo | `modules/product-images/product-images.service.ts` | `create`, `update` |
| Đội, mùa, giải, mẫu áo | `modules/{teams,seasons,competitions,kit-designs}/` | |
| Giỏ hàng | `modules/carts/carts.service.ts` | `addItem`, `buildCart` |
| Đặt hàng | `modules/orders/orders.service.ts` | `create`, `placeOrder` |
| Chống đặt trùng | `modules/orders/idempotency-key.ts` | `readIdempotencyKey` |
| Đổi trạng thái, hủy đơn | `modules/orders/orders.service.ts` | `changeStatus` |
| Luật chuyển trạng thái | `modules/orders/transitions/` | |
| Chuyển khoản | `modules/payments/payments.service.ts` | `getOrCreate`, `saveTransfer` |
| Tự hủy đơn quá hạn | `modules/payments/unpaid-orders.service.ts` | `run` |
| Tự hỏi SePay | `modules/payments/sepay-sync.service.ts`, `sepay-api.service.ts` | `checkSoon`, `readTransfers` |
| Mã giảm giá | `modules/coupons/coupons.service.ts` | `findAvailable`, `check`, `use` |
| Áo tự thiết kế | `modules/custom-designs/custom-designs.service.ts` | |
| Đánh giá | `modules/reviews/reviews.service.ts` | `create` |
| Yêu thích | `modules/wishlists/wishlists.service.ts` | |
| Địa chỉ | `modules/user-addresses/user-addresses.service.ts` | |
| Thống kê | `modules/dashboard/dashboard.service.ts` | `getOverview` |
| Gửi mail | `modules/queue/queue.service.ts`, `modules/mail/` | |
| Thư về đơn hàng | `modules/orders/order-mail.service.ts`, `modules/mail/order-mail.template.ts` | `sendPlaced`, `sendPaid`, `sendCancelled` |
| Tạo, sửa bảng | `src/migrations/`, `src/database/` | |

## 4. Đăng ký, đăng nhập

### Đăng ký

1. Đổi email thành chữ thường, vì PostgreSQL coi `An@x.com` và `an@x.com` là khác nhau.
2. Email đã có thì trả 409.
3. Băm mật khẩu bằng bcrypt rồi mới lưu.
4. Gửi thư có link xác nhận email.

### Xác nhận email

Không có bước này thì ai cũng đăng ký được bằng email của người khác, rồi người đó nhận thư về những đơn hàng họ không đặt.

1. `sendLink` tạo một mã ngẫu nhiên, gửi link `/verify-email?token=...` tới email. Redis chỉ giữ **bản băm** của mã, hết hạn sau 24 giờ.
2. Khách bấm link, trang web gửi mã về `POST /users/verify-email`.
3. `verify` băm mã, tìm ra tài khoản trong Redis, đặt `users.email_verified = true`.

**Chưa xác nhận thì sao?** Vẫn đăng nhập, xem áo, bỏ vào giỏ được. Chỉ **đặt hàng** bị `VerifiedEmailGuard` chặn, trả 403.

- **Vì sao không chặn từ lúc đăng nhập?** Thư tới chậm vài phút thì khách bỏ đi luôn. Để họ xem áo trong lúc chờ.
- **Vì sao guard hỏi database, không đọc trong token?** Token được tạo lúc đăng nhập nên còn ghi "chưa xác nhận". Hỏi database thì khách vừa bấm link là đặt được ngay.
- **Vì sao dùng xong không xóa mã?** Khách hay bấm link hai lần. Xóa thì lần hai báo lỗi, khách tưởng hỏng. Dùng lại mã cũng không làm được gì thêm.
- **Vì sao giới hạn gửi lại** (cách 1 phút, 5 lần mỗi ngày)? Để không ai dùng web này gửi thư quấy rầy người khác.

Ba trường hợp được coi là đã xác nhận mà không cần bấm link: đăng nhập Google (Google kiểm tra rồi), đặt lại mật khẩu qua email (đã bấm link trong thư), và tài khoản có từ trước khi có chức năng này.

### Đăng nhập

`authenticate` đi theo từng bước, mỗi bước là một hàm nhỏ:

```
validateUser                  đúng email, mật khẩu, tài khoản không bị khóa
→ revokeExistingDeviceSession thu hồi phiên cũ của cùng thiết bị
→ generateAccessToken         ký JWT gồm id, quyền, mã phiên
→ generateRefreshToken        chuỗi ngẫu nhiên
→ generateCsrfToken           chuỗi ngẫu nhiên
→ saveSession                 ghi phiên vào Redis
→ sendLoginMail               báo cho chủ tài khoản
→ authResponse                đặt cookie, trả access token
```

Có ba mã, mỗi mã một việc:

| Mã | Nằm ở đâu | Để làm gì |
|---|---|---|
| Access token | Bộ nhớ của trang web | Gửi kèm mỗi request |
| Refresh token | Cookie `HttpOnly` | Xin access token mới. JavaScript không đọc được |
| CSRF token | `localStorage` | Phải gửi kèm khi làm mới, để web khác không lợi dụng cookie được |

**Vì sao vừa JWT vừa Redis?** JWT ký xong thì còn hạn là còn dùng được, không thu hồi được. Vì vậy `JwtStrategy.validate` hỏi thêm Redis xem phiên còn không. Đăng xuất hoặc đổi mật khẩu là token chết ngay.

**Vì sao sai email và sai mật khẩu trả cùng một câu?** Nếu khác nhau, người lạ dò được email nào có tài khoản. "Quên mật khẩu" cũng trả lời giống nhau vì lý do đó.

**Tối đa 5 thiết bị mỗi tài khoản:** máy thứ 6 đăng nhập thì máy lâu không dùng nhất bị đăng xuất (`keepNewestSessions`). Mọi chỗ thu hồi phiên đều dùng chung `revokeSavedSession`: đánh dấu phiên đã thu hồi **và** xóa refresh token. Quên bước xóa thì máy bị đá ra vẫn tự xin lại token được.

**Chống dò mật khẩu:** `guard/login-throttler.guard.ts` cho 10 lần mỗi phút, đếm theo IP và email.

### Google

1. Trình duyệt gửi mã Google vừa cấp.
2. `getProfile` kiểm tra chữ ký, hạn dùng, và mã có cấp cho đúng web này không. Không bao giờ tin email do trình duyệt tự gửi.
3. Tìm theo `google_id`, rồi theo email, chưa có thì tạo.
4. Tạo phiên như đăng nhập thường.

Tài khoản mật khẩu có cùng email thì bị **xóa mật khẩu cũ** ở lần đầu vào bằng Google. Đăng ký xong là đăng nhập được, chưa cần xác nhận email, nên người lạ có thể đã đăng ký trước bằng email của bạn.

### Quên mật khẩu

Token gửi qua mail, còn Redis chỉ giữ **bản băm** của nó. Token dùng một lần, hết hạn sau 1 giờ. Đổi xong thì mọi thiết bị bị đăng xuất.

## 5. Sản phẩm, kho, ảnh

Dữ liệu áo đi theo chuỗi:

```
team, season, competition → kit_designs → products → product_variants (size, giá, kho)
                                                   → product_images → media_assets (file ảnh)
```

- **`kit_designs`** là mẫu áo có thật trong bóng đá. **`products`** là món đang bán. Tách ra vì một mẫu áo có thể không bán.
- **Giá và kho chỉ nằm ở `product_variants`.** Size M và size L là hai dòng kho khác nhau, nên không để ở `products`.

### Lỗi N+1 và cách tránh

`toDtos` trong `products.service.ts` lấy size và ảnh của **cả danh sách** bằng 2 câu truy vấn. Nếu hỏi riêng từng áo thì 100 áo mất 200 câu.

### Lưu sẵn danh sách áo trong Redis

Mỗi câu hỏi tới Supabase mất khoảng 0,13 giây chỉ để đi và về, nên trước đây mở web mất gần 4 giây. Giờ có ba thay đổi:

1. `findAll` hỏi danh sách và tổng số **cùng lúc** bằng `Promise.all`, không chờ nhau.
2. Kết quả trang đầu được giữ trong Redis (`product-cache.ts`), lần sau trả về trong khoảng 0,02 giây. Backend tải sẵn ngay lúc khởi động.
3. Kết nối tới Supabase rảnh 5 phút mới đóng, vì mở lại mất khoảng 1 giây.

**Làm sao không hiện giá cũ?** `ClearProductCacheInterceptor` gắn trên các controller làm đổi thông tin áo (sản phẩm, size, ảnh, đội, đơn hàng...). Ghi thành công thì nó bỏ bản lưu, rồi mới trả lời. Dùng interceptor để không phải nhớ gọi hàm xóa ở từng service.

**Vì sao đổi "phiên bản" thay vì xóa key?** Admin sửa giá đúng lúc một request khác đang tải dở thì request đó sẽ ghi giá cũ vào **sau** khi xóa. Có phiên bản thì nó ghi vào phiên bản cũ, không ai đọc nữa.

**Sửa thẳng trong Supabase** thì web không biết, phải chạy lại backend hoặc chờ tối đa 1 giờ.

### Sửa kho

```ts
.set({ stockQuantity: () => 'stock_quantity + :delta' })
.where('id = :id AND stock_quantity + :delta >= 0', { id, delta })
```

Không đọc số cũ, tính rồi ghi lại. Hai người cùng làm vậy thì cùng đọc ra 5, cùng ghi 4, mất một lần trừ. Để database tự cộng trong **một câu UPDATE** thì không bị.

### Ảnh

`common/interceptors/product-images.interceptor.ts` chỉ nhận JPEG, PNG, WebP, mỗi file tối đa 5 MB, mỗi lần tối đa 10 file, và **tự đặt tên file mới** để người gửi không chọn được đường dẫn. Lưu database lỗi thì file vừa ghi bị xóa, không để lại file thừa.

## 6. Giỏ hàng

`carts.service.ts`:

- **Giỏ lưu trong database**, nên đăng nhập máy khác vẫn thấy.
- **Không lưu giá trong giỏ.** `buildCart` lấy giá hiện tại của variant. Shop đổi giá thì giỏ đổi theo.
- **Cùng áo, khác tên in là hai dòng.** Cùng áo, cùng tên và số thì cộng dồn. Luật này do ràng buộc `UNIQUE` của `cart_items` giữ.
- **`issue`** cho biết dòng nào có vấn đề: ngừng bán, hết hàng, không đủ số lượng. Dòng có vấn đề không tính vào tổng tiền.
- Mỗi dòng tối đa 10 áo.

**Vì sao không in tên thì lưu `''` chứ không phải `NULL`?** PostgreSQL coi hai `NULL` là khác nhau, nên `UNIQUE` sẽ không chặn được dòng trùng.

## 7. Đặt hàng

Đây là phần quan trọng nhất. `placeOrder` trong `orders.service.ts`:

| Bước | Việc | Hàm |
|---|---|---|
| 0 | Khóa giỏ, xem lần đặt này đã thành đơn chưa | `lockCart` |
| 1 | Lấy các dòng sẽ mua | `loadCartItems` |
| 2 | Kiểm tra còn bán, đủ hàng | `assertCartItemsValid` |
| 3 | Trừ kho | `deductStock` |
| 4 | Tính tiền, áp mã giảm giá, phí ship | `priceLines`, `couponsService.use` |
| 5 | Tạo đơn | |
| 6 | Chép từng món vào `order_items` | |
| 7 | Xóa món đã mua khỏi giỏ | |

**Tiền:** ship 30.000đ, đơn từ 1.000.000đ thì miễn phí. Tổng = tiền hàng − giảm giá + ship. Client **không gửi giá**, backend tự tính từ database. Tin giá do client gửi thì ai cũng mua áo giá 1đ được.

**Vì sao cả 7 bước nằm trong một transaction?** Lỗi ở bước 6 mà kho đã trừ ở bước 3 thì mất hàng oan. Transaction bảo đảm hoặc xong hết, hoặc như chưa có gì.

**Vì sao khóa giỏ (`pessimistic_write`)?** Hai lần đặt cùng lúc của một khách phải xếp hàng.

**Vì sao trừ kho theo thứ tự id?** Đơn A khóa áo 1 rồi chờ áo 2, đơn B khóa áo 2 rồi chờ áo 1: cả hai chờ nhau mãi (**deadlock**). Ai cũng đi từ id nhỏ tới lớn thì không xảy ra.

**Vì sao chép tên, giá, địa chỉ vào đơn?** Gọi là **snapshot**. Mai shop đổi giá hoặc khách sửa địa chỉ, đơn cũ vẫn phải giữ đúng như lúc đặt.

## 8. Idempotency key: chống đặt trùng

### Vấn đề

1. Khách bấm đặt hàng. Backend tạo đơn xong.
2. Mạng đứt đúng lúc trả lời về. Khách thấy "Không kết nối được máy chủ".
3. Khách bấm lại.

Trước đây lần bấm lại báo "Giỏ hàng trống", vì giỏ đã bị xóa ở lần đầu. Khách tưởng đặt hỏng, dù đơn đã có. Tệ hơn, nếu giỏ vừa có thêm món (mở ở tab khác) thì lần bấm lại tạo ra **đơn thứ hai**.

**Idempotent** nghĩa là làm nhiều lần vẫn cho kết quả như làm một lần.

### Cách làm

Frontend tạo một mã cho mỗi lần mở trang thanh toán và gửi trong header. Bấm lại thì gửi đúng mã đó.

```
POST /v1/api/orders
Idempotency-Key: 3f1c9a52-7d0e-4b8f-9a61-2c5e8d7b1f04
```

```mermaid
sequenceDiagram
  participant K as Trình duyệt
  participant B as Backend
  participant D as PostgreSQL
  K->>B: Đặt hàng, mã ABC
  B->>D: Khóa giỏ, tìm đơn có mã ABC: chưa có
  B->>D: Tạo đơn 77, lưu kèm mã ABC
  B--xK: Mạng đứt, không nhận được trả lời
  K->>B: Bấm lại, vẫn mã ABC
  B->>D: Khóa giỏ, tìm đơn có mã ABC: thấy đơn 77
  B->>K: Trả đơn 77, không tạo đơn mới
```

### Code nằm ở đâu

| File | Việc |
|---|---|
| `modules/orders/idempotency-key.ts` | Kiểm tra mã: 16 tới 64 ký tự, chỉ chữ, số, `-`, `_` |
| `modules/orders/orders.controller.ts` | Đọc header `Idempotency-Key` |
| `modules/orders/orders.service.ts` | Bước 0 của `placeOrder`: tìm đơn cũ |
| `entities/order.entity.ts` | Cột `idempotency_key` và `UNIQUE (user_id, idempotency_key)` |
| `frontend/src/pages/checkout/CheckoutForm.tsx` | Tạo mã |
| `frontend/src/api/client.ts` | `apiPostOnce` gửi mã trong header |

Phần chính:

```ts
const cart = await this.lockCart(manager, userId);
if (idempotencyKey) {
  const oldOrder = await manager.findOne(Order, {
    select: { id: true },
    where: { userId, idempotencyKey },
  });
  if (oldOrder) return oldOrder.id;
}
```

### Vì sao viết như vậy

- **Khóa trước, tìm sau.** Làm ngược lại thì hai request cùng lúc đều tìm thấy "chưa có", rồi request sau báo lỗi giỏ trống. Khóa trước thì request sau chờ request đầu xong, nên chắc chắn thấy đơn.
- **Vẫn cần `UNIQUE`.** Khóa là lớp thứ nhất. `UNIQUE` là lớp cuối: sau này ai viết sai code thì database vẫn chặn.
- **Mã lưu ngay trong dòng đơn, không lưu ở Redis.** Đơn và mã được ghi trong cùng transaction, nên không có chuyện có đơn mà mất mã. Đặt lỗi (hết hàng) thì mã cũng không bị giữ, khách sửa giỏ rồi bấm lại được.
- **`UNIQUE` theo cả `user_id`.** Hai khách tình cờ trùng mã vẫn là hai đơn, và không ai lấy được đơn của người khác bằng cách đoán mã.
- **Cột cho phép `NULL`.** Nơi gọi API không gửi mã (như Swagger) vẫn đặt được. PostgreSQL cho nhiều dòng `NULL` trong `UNIQUE`.

**Cần biết:** gửi lại cùng mã thì luôn nhận **đơn đầu tiên**, kể cả khi khách vừa đổi địa chỉ hay cách trả tiền. Trang đơn hàng hiện đúng thông tin đã lưu, khách muốn khác thì hủy đơn rồi đặt lại.

### Những chỗ khác cũng chống trùng

| Chỗ | Cách chặn |
|---|---|
| Tiền vào từ SePay | `UNIQUE (reference)`: mã giao dịch của ngân hàng chính là idempotency key |
| Mở trang chuyển khoản nhiều lần | Mỗi đơn chỉ có một khoản thanh toán, `INSERT ... ON CONFLICT DO NOTHING` |
| Đánh giá | `UNIQUE (order_item_id)` |
| Yêu thích | Khóa chính `(user_id, product_id)`, trùng thì coi như xong |

### Đã thử thế nào

`backend/test/orders.e2e-spec.ts` thử: gửi lại, đặt lỗi rồi đặt lại, hai khách trùng mã, mã sai dạng. Riêng trường hợp **8 request cùng lúc** được thử tay trên PostgreSQL thật, 15 lần đều chỉ ra một đơn. Bộ test dùng PGlite, chỉ có một phiên, nên không thử được chuyện "cùng lúc" này.

## 9. Trạng thái đơn, hủy đơn

```mermaid
stateDiagram-v2
  [*] --> PENDING
  PENDING --> CONFIRMED
  CONFIRMED --> PROCESSING
  PROCESSING --> SHIPPED
  SHIPPED --> DELIVERED
  PENDING --> CANCELLED
  CONFIRMED --> CANCELLED
  PROCESSING --> CANCELLED
  SHIPPED --> RETURNED
  DELIVERED --> RETURNED
```

Luật nằm trong **một bảng** ở `modules/orders/transitions/order-status.transitions.ts`, không rải `if` khắp nơi. Muốn đổi luật thì sửa một chỗ.

Luật thêm trong `changeStatus`:

- Khách chỉ hủy được khi đơn còn `PENDING` và chưa trả tiền.
- Đơn chuyển khoản phải `PAID` rồi mới `CONFIRMED` được.
- Đơn COD giao xong (`DELIVERED`) thì tự thành `PAID`, vì shipper đã thu tiền.
- Hủy hoặc trả hàng thì cộng lại kho. Chỉ **hủy** mới trả lại lượt dùng mã giảm giá.

`lockOrder` khóa dòng đơn trước khi kiểm tra. Không khóa thì bấm hủy hai lần cùng lúc sẽ cộng kho hai lần.

## 10. Thanh toán chuyển khoản

```mermaid
flowchart TD
  A[Khách mở trang đơn] --> B[getOrCreate: tạo khoản thanh toán, trả link QR]
  B --> C[Khách chuyển tiền, nội dung là mã đơn]
  C --> D{Biết tiền vào bằng cách nào?}
  D -->|Web tự hỏi SePay| E[sepay-sync.service.ts]
  D -->|SePay gọi vào| F[webhook]
  E --> G[saveTransfer]
  F --> G
  G --> H{Đúng mã đơn, đúng số tiền,<br/>đơn còn PENDING?}
  H -->|Đúng hết| I[Đơn thành PAID]
  H -->|Sai một điều| J[Ghi lại để admin xem]
```

- **Tự hỏi SePay** chạy khi khách đang mở trang chuyển khoản (cách nhau ít nhất 5 giây) và mỗi phút một lần. Không ai chờ trả tiền thì không hỏi. Cách này chạy được trên localhost.
- **Webhook** không bắt buộc. Nó được bảo vệ bằng `guard/sepay.guard.ts`: chưa cấu hình khóa thì chặn hết.
- **Thiếu hay thừa tiền đều không tự xác nhận.** Trả lại tiền thừa là việc cần người quyết định.
- **Không bao giờ tin trình duyệt nói "đã trả tiền".** Chỉ tin SePay.
- `find-payment-code.ts` bỏ dấu cách và ký tự lạ rồi mới tìm mã đơn, vì ngân hàng hay thêm chữ vào nội dung.

### Tự hủy đơn quá hạn

Đơn chuyển khoản giữ áo trong kho. Khách không trả tiền trong 24 giờ thì `unpaid-orders.service.ts` tự hủy, 10 phút xem một lần:

1. Tìm đơn chuyển khoản còn `PENDING`, chưa trả, đặt hơn 24 giờ (`payment-deadline.ts`).
2. Hỏi SePay lần cuối. **Không hỏi được thì chưa hủy**, vì có thể khách đã chuyển mà web chưa biết.
3. Tìm lại rồi hủy từng đơn bằng `cancelUnpaid`. Hàm này dùng chung `changeStatus` với khách tự hủy, nên kho và mã giảm giá được trả lại như nhau.

Khách có chuyển nhưng **sai số tiền** thì không tự hủy, để admin xử lý. Tiền vào sau khi đơn đã hủy thì cũng được ghi lại cho admin xem.

Backend phải đang chạy thì việc này mới chạy. Tắt máy qua đêm thì sáng bật lên, khoảng 10 phút sau nó sẽ xử lý.

## 11. Mã giảm giá

| Lúc nào | Hàm | Có tính là đã dùng không |
|---|---|---|
| Mở trang thanh toán | `findAvailable` | Không |
| Bấm vào mã | `check` | Không, chỉ xem trước |
| Đặt hàng | `use` | **Có** |
| Hủy đơn | `giveBack` | Trả lại lượt |

`use` kiểm tra lại từ đầu và chạy trong transaction của việc đặt hàng, nên đặt lỗi thì không mất lượt. Lượt dùng cộng bằng một câu `UPDATE` có điều kiện, giống trừ kho: còn 1 lượt mà hai người dùng cùng lúc thì chỉ một người được.

`calculate-discount.ts` là hàm tính thuần: không đụng database, nên viết test rất nhanh.

Giảm tối đa 90%, và mã giảm số tiền cố định phải nhỏ hơn đơn tối thiểu, vì đơn 0đ không chuyển khoản được.

## 12. Áo tự thiết kế, đánh giá, yêu thích, địa chỉ

- **Áo tự thiết kế** (`custom-designs`): chỉ lưu họa tiết, ba màu, tên và số, không lưu ảnh. Giỏ hàng trỏ tới thiết kế nên sửa là đổi theo. Đơn hàng giữ **bản sao** nên không đổi. Mỗi khách tối đa 50 thiết kế.
- **Đánh giá** (`reviews`): phải là món trong đơn của mình, đơn đã `DELIVERED`, và chưa đánh giá món đó. Điểm trung bình do database tính trên tất cả đánh giá.
- **Yêu thích** (`wishlists`): thêm hai lần vẫn là một, bỏ khi chưa thích cũng không lỗi.
- **Địa chỉ** (`user-addresses`): địa chỉ đầu tiên luôn là mặc định. Xóa địa chỉ mặc định thì địa chỉ mới nhất lên thay.

Cả bốn đều tìm theo **id và `userId`**. Đổi số trên URL cũng không xem được dữ liệu của người khác.

## 13. Thống kê cho admin

`dashboard.service.ts` viết SQL trực tiếp. Cộng hàng nghìn đơn là việc database làm nhanh, còn tải hết về rồi cộng bằng JavaScript thì chậm. Doanh thu chỉ tính đơn `PAID`. Ngày tính theo giờ Việt Nam.

## 14. Gửi email

```
Service → queue.service.ts (bỏ việc vào Redis) → email.processor.ts (lấy ra) → mail.service.ts (gửi)
```

| Thư | Gửi lúc nào |
|---|---|
| Xác nhận email | Đăng ký bằng mật khẩu, hoặc bấm gửi lại |
| Chào mừng | Tài khoản mới tạo bằng Google |
| Báo đăng nhập | Mỗi lần đăng nhập |
| Đặt lại mật khẩu | Khách yêu cầu |
| Đã nhận đơn | Đặt hàng xong. Đơn chuyển khoản có ghi hạn trả tiền |
| Đã nhận tiền | SePay báo tiền vào đúng, hoặc admin đánh dấu đã trả |
| Đơn bị hủy | Khách hủy, cửa hàng hủy, hoặc quá hạn trả tiền. Thư ghi rõ lý do |

Gửi lỗi thì thử lại, tối đa 3 lần. Máy chủ mail hỏng thì khách **vẫn đăng nhập và đặt hàng được**, vì gửi thư chạy riêng ở phía sau. Riêng khách mới sẽ chưa đặt được, vì cần link trong thư.

### Thư về đơn hàng

Hai file, mỗi file một việc: `order-mail.service.ts` lấy đơn từ database và bỏ vào hàng đợi, `order-mail.template.ts` ghép thành chữ.

- **Luôn gửi sau khi transaction xong.** Gửi ở bên trong mà transaction bị hoàn tác thì khách nhận thư về một đơn không tồn tại.
- **Không gửi trùng.** Đặt lại cùng idempotency key thì `placeOrder` trả `isNew = false`, không gửi nữa. SePay báo hai lần thì lần sau bị chặn từ trước.
- **`escapeHtml`** đổi `<` thành `&lt;` cho mọi chữ khách nhập. Không có nó, ai đó đặt tên người nhận là một đoạn HTML thì chèn được link giả vào thư của cửa hàng.
- Đơn COD giao xong thì không gửi thư "đã nhận tiền", vì khách vừa đưa tiền tận tay.

## 15. Migration: sửa bảng trong database

Migration là file ghi lại **từng lần sửa bảng**, nằm trong `src/migrations`. Trước đây `synchronize` tự sửa bảng theo entity. Cách đó tiện nhưng nguy hiểm: đổi tên một cột thì nó xóa cột cũ, mất luôn dữ liệu.

**Khi backend khởi động**, TypeORM xem bảng `migrations` trong database để biết file nào chạy rồi, rồi chạy những file còn lại theo thứ tự số ở đầu tên. Tất cả nằm trong một transaction, lỗi thì hoàn tác hết.

| File | Việc |
|---|---|
| `...InitialSchema` | Tạo mọi bảng. Database đã có bảng thì bỏ qua |
| `...AddOrderIdempotencyKey` | Thêm cột `orders.idempotency_key` |
| `...AddUserEmailVerified` | Thêm cột `users.email_verified`, tài khoản cũ được coi là đã xác nhận |

### Muốn thêm hoặc sửa cột thì làm sao

1. Tắt backend, rồi sửa entity trong `src/entities`.
2. Chạy lệnh dưới. Nó so entity với database rồi viết sẵn file, **chưa sửa gì** trong database:

   ```powershell
   npm run migration:generate -- src/migrations/AddProductBrand
   ```

3. **Mở file ra đọc.** Thấy `DROP COLUMN` mà bạn chỉ muốn đổi tên cột thì thay bằng `ALTER TABLE ... RENAME COLUMN ... TO ...`.
4. Có `CREATE TABLE` thì thêm `ALTER TABLE "ten_bang" ENABLE ROW LEVEL SECURITY`, nếu không API công khai của Supabase đọc được bảng đó.
5. Bật lại backend, migration tự chạy.

**Đừng sửa file đã chạy**, vì TypeORM không chạy lại nó. Muốn sửa tiếp thì tạo file mới.

`test/migrations.e2e-spec.ts` tạo database chỉ bằng các file này rồi so với entity. Sửa entity mà quên tạo migration, hoặc quên bật RLS, thì test báo lỗi.

## 16. Những quy tắc lặp lại khắp code

| Quy tắc | Vì sao |
|---|---|
| Import kết thúc bằng `.js` | Dự án dùng ESM, Node bắt buộc ghi đủ đuôi |
| `id` là chuỗi | Cột `bigint` lớn hơn số mà JavaScript giữ chính xác được |
| `decimalTransformer` cho cột tiền | PostgreSQL trả `DECIMAL` dạng chuỗi |
| `plainToInstance` kèm `excludeExtraneousValues` | Chỉ trả trường có `@Expose()`, không lộ `passwordHash` |
| Lấy `userId` từ token, không từ body | Client gửi id của người khác cũng vô ích |
| Route cố định đứng trước `:id` | NestJS xét từ trên xuống, `:id` khớp cả chữ `admin` |
| Chặn trùng bằng `UNIQUE` rồi bắt lỗi | Kiểm tra trước rồi thêm thì hai request cùng lúc vẫn lọt |
| Một câu `UPDATE` có điều kiện cho số lượng | Không bị ghi đè, không bị âm |

## 17. Chỗ còn thiếu

- Chưa gửi mail khi đơn được xác nhận, đang giao, đã giao.
- Khách chưa đổi được email của tài khoản.
- Chưa ghi lịch sử nhập, xuất kho.

## 18. Nên đọc code theo thứ tự nào

1. `modules/coupons`: ngắn, đủ mọi phần của một module.
2. `modules/carts`: thêm phần nhiều bảng liên quan.
3. `modules/orders`: transaction, khóa, idempotency key.
4. `modules/payments`: làm việc với dịch vụ bên ngoài.
5. `modules/auth`: dài và khó nhất, để sau cùng.

Muốn xem một chức năng phải chạy đúng thế nào thì đọc `backend/test/*.e2e-spec.ts`: mỗi test là một câu chuyện mua hàng ngắn.
