# Giai đoạn 7: Tích hợp

## 1. Giai đoạn này là gì, vì sao cần

Tích hợp là nối các phần đã làm riêng thành một hệ thống chạy thật: **React → NestJS → Supabase**, cộng với SePay.

Từng phần chạy tốt một mình chưa chắc nối vào nhau đã chạy. Hai bên có thể hiểu khác nhau về tên trường, kiểu dữ liệu hay cách báo lỗi. Bản mô tả hai bên cùng tuân theo gọi là **hợp đồng API** (xem [api.md](api.md)).

> **Ví dụ thật trong dự án:** API tải ảnh trả dữ liệu trần, trong khi mọi API khác bọc trong `ApiResponse`. Backend chạy đúng, frontend chạy đúng, nhưng nối lại thì admin tải ảnh xong không thấy ảnh. Chỉ khi tích hợp mới lộ ra.

## 2. Áp dụng vào KickOff Store

### 2.1. Đường đi của dữ liệu

```mermaid
flowchart LR
  P[Trang<br/>pages/] --> H[Hook<br/>hooks/]
  H --> A[Hàm gọi API<br/>api/cart.ts]
  A --> C[api/client.ts]
  C -->|HTTP| B[NestJS]
```

| Lớp | Việc | Không làm |
|---|---|---|
| Trang | Hiển thị, nhận thao tác | Không gọi `fetch` |
| Hook | Giữ dữ liệu, trạng thái tải và lỗi | Không biết URL |
| `api/*.ts` | Mỗi API một hàm, có kiểu dữ liệu | Không giữ dữ liệu |
| `client.ts` | Gắn token, đọc JSON, đổi lỗi | Không biết nghiệp vụ |

Đổi đường dẫn API thì chỉ sửa một dòng trong `api/`.

### 2.2. Đổi dữ liệu API sang dữ liệu giao diện

Mở `frontend/src/api/products.ts`, hàm `toProduct`. API trả giá ở từng size (`variants[].price`), còn thẻ sản phẩm cần **một** giá, nên hàm này lấy giá thấp nhất.

Vì sao không dùng thẳng dữ liệu API trong component? Vì khi backend đổi tên trường, bạn phải sửa hàng chục component. Có hàm đổi thì sửa một chỗ.

### 2.3. Đăng nhập và làm mới token

Có hai loại token:

| | Access token | Refresh token |
|---|---|---|
| Dùng để | Gửi kèm mỗi request | Xin access token mới |
| Sống | 1 giờ | Lâu hơn |
| Cất ở đâu | Biến trong bộ nhớ (`api/session.ts`) | Cookie `HttpOnly` |

**Vì sao không cất access token vào `localStorage`?** Script lạ chèn được vào trang (lỗi **XSS**) sẽ đọc được `localStorage`. Biến trong module thì khó lấy hơn, còn cookie `HttpOnly` thì JavaScript không đọc được.

Đổi lại, F5 là mất access token. Vì vậy `useAuth.ts` xin lại khi mở trang:

```mermaid
sequenceDiagram
  participant R as React
  participant N as NestJS
  R->>N: POST /auth/refresh (cookie + csrf token)
  N-->>R: access token mới
  R->>N: GET /users/me
  N-->>R: thông tin người dùng
```

Trong lúc chờ, `ready` là `false` và trang hiện "LOADING...". Thiếu bước này, người đã đăng nhập bấm F5 sẽ bị đá về trang đăng nhập.

**CSRF token** để làm gì? Trình duyệt tự gửi cookie, kể cả khi trang web lạ gây ra request. Trang lạ không biết csrf token, nên backend phân biệt được.

**Vì sao nhiều request phải chờ chung một lần làm mới?** Refresh token chỉ dùng được một lần. Trang hồ sơ gọi 3 API cùng lúc, token vừa hết hạn, nếu cả 3 tự đi làm mới thì 2 cái sau bị từ chối và khách bị đăng xuất. Biến `refreshing` trong `session.ts` giữ một Promise chung cho cả ba.

### 2.4. Giỏ hàng

Mỗi thao tác đều nhận lại **cả giỏ** từ backend (`setCart(await ...)`), không tự cộng trừ ở React. Lý do: giá và tồn kho có thể vừa thay đổi. Chỉ backend biết số đúng.

### 2.5. Ba trạng thái của mọi màn hình

Dữ liệu giả có ngay lập tức, dữ liệu thật thì không. Màn nào gọi API cũng phải trả lời ba câu: đang tải thì hiện gì, lỗi thì hiện gì, trống thì hiện gì.

`hooks/useLoad.ts` gom việc đó lại:

```tsx
const { data, error, reload } = useLoad(getAddresses)
```

Trong hook có `lastRequest`: gõ tìm kiếm "ar" rồi "arsenal", kết quả của "ar" có thể về **sau**. Không đánh số thì kết quả cũ đè lên kết quả mới. Lỗi này tên là **race condition**.

### 2.6. Chuyển khoản

1. Khách đặt đơn `BANK_TRANSFER`, sang trang `/orders/:id`.
2. `BankPayment.tsx` gọi `POST /payments/orders/:id` để lấy mã QR.
3. Cứ 5 giây trang tải lại đơn một lần. Cách hỏi lặp lại này gọi là **polling**.
4. SePay gọi webhook, backend đổi đơn thành `PAID`, lần hỏi kế tiếp trang tự đổi.

React không có nút "Tôi đã chuyển tiền", vì lời của trình duyệt không đáng tin.

### 2.7. Trang quản trị

| Mục | API |
|---|---|
| Overview | `GET /dashboard` |
| Products: thêm, trạng thái, giá, kho, ảnh | `/products`, `/product-variants`, `/media-assets`, `/product-images` |
| Orders: xem chi tiết và mẫu in, đổi trạng thái, đánh dấu đã trả | `/orders/admin` |
| Discounts: tạo, bật, tắt mã | `/coupons` |
| Customers | `GET /users/all` |
| Payments | `GET /payments/admin/transactions` |

Vào bằng tài khoản admin, đường dẫn `/admin`. Tạo admin: đăng ký trên web rồi chạy `npm run make-admin -- email` trong `backend/`.

React ẩn trang admin với khách, nhưng **đó không phải bảo mật**. Ai cũng sửa được code trong trình duyệt của mình. Việc chặn thật là `RolesGuard` ở backend.

**Thay ảnh sản phẩm:** Products → PRICE, STOCK, IMAGES → + ADD IMAGE → SET AS MAIN → REMOVE ảnh cũ. Nhận JPG, PNG, WebP tối đa 5 MB.

### 2.8. Trang tự thiết kế áo

`/custom`, thư mục `pages/custom`. `CustomPage` giữ state `design`, `JerseyPreview` vẽ áo từ state đó bằng SVG. Đổi màu là state đổi, React vẽ lại ngay, không cần gọi backend.

Khách chưa đăng nhập vẫn thiết kế được. Bản nháp nằm trong `sessionStorage`, nên đăng nhập xong quay lại không mất.

## 3. Vì sao làm theo cách này

- **Vì sao tải hết sản phẩm rồi lọc ở React?** Với 100 áo thì nhanh và code ngắn. Nhược điểm: vài nghìn áo sẽ chậm. Khi đó chuyển việc lọc sang backend, API `/products` đã có sẵn `page`, `limit`, `search`.
- **Vì sao chưa dùng Axios, React Query, Redux?** Tự viết một lần để hiểu chúng giải quyết việc gì. Hiểu rồi hãy dùng thư viện.
- **Vì sao phí ship nằm ở cả hai bên?** React chỉ để hiển thị trước. Số tiền thật do `orders.service.ts` tính. Đổi phí thì nhớ sửa cả `utils/cartTotals.ts`.

## 4. Lỗi người mới hay gặp

| Hiện tượng | Nguyên nhân |
|---|---|
| Lỗi CORS ở console | `FRONTEND_URL` trong `.env` khác địa chỉ đang mở |
| F5 là bị đăng xuất | Quên `credentials: 'include'`, hoặc mở web bằng `127.0.0.1` trong khi backend là `localhost` |
| `id === 5` luôn sai | Backend trả id dạng chuỗi `'5'` |
| Đặt hàng bị hai đơn | Không khóa nút khi đang gửi (xem `sending` trong `CheckoutForm.tsx`) |
| "Không kết nối được máy chủ" | Chưa chạy backend, hoặc Redis chưa bật |

## 5. Tự kiểm tra

1. Mở DevTools, tab Network, thêm áo vào giỏ. Request nào được gửi, có header `Authorization` không?
2. Tắt backend rồi F5 trang cửa hàng. Trang hiện gì? Đoạn code nào làm việc đó?
3. Đổi `price` trong request `POST /orders` bằng Postman. Giá đơn hàng có đổi không, vì sao?

<details>
<summary>Gợi ý trả lời</summary>

1. `POST /carts/me/items`, có `Authorization: Bearer ...` do hàm `send` trong `client.ts` gắn.
2. Câu báo lỗi và nút TRY AGAIN, do `withProducts` trong `App.tsx`.
3. Không. `price` không có trong DTO nên bị bỏ, và backend lấy giá từ `product_variants`.

</details>

Tiếp theo: [giai đoạn 8, kiểm thử](08-testing.md).
