# Giai đoạn 4: Kiến trúc hệ thống

## 1. Giai đoạn này là gì, vì sao cần

Kiến trúc trả lời: hệ thống gồm những **phần** nào, mỗi phần **chịu trách nhiệm** gì, và chúng **nói chuyện** với nhau ra sao.

```mermaid
flowchart LR
  B[Trình duyệt<br/>React] -->|HTTP, JSON| A[Backend<br/>NestJS]
  A -->|SQL| P[(PostgreSQL<br/>Supabase)]
  A -->|phiên đăng nhập, hàng đợi| R[(Redis)]
  S[SePay] -->|webhook| A
  A -->|email| M[Máy chủ mail]
```

**Vì sao React không nói chuyện thẳng với database?** Code chạy trong trình duyệt thì ai cũng đọc và sửa được. Nếu React giữ mật khẩu database, khách có thể tự đổi giá áo thành 0đ. Backend là người gác cổng: mọi quy tắc quan trọng phải nằm ở đó.

## 2. Áp dụng vào KickOff Store

### 2.1. Kiến trúc backend

Một request đi qua các lớp sau:

```mermaid
flowchart TD
  R[Request] --> G[Guard<br/>bạn là ai, có quyền không]
  G --> V[Pipe<br/>dữ liệu có hợp lệ không]
  V --> C[Controller<br/>nhận request, gọi service]
  C --> S[Service<br/>quy tắc nghiệp vụ]
  S --> E[Repository<br/>đọc ghi database]
  E --> D[(PostgreSQL)]
  S -.lỗi.-> F[Exception filter<br/>đổi lỗi thành JSON]
```

| Lớp | Ở đâu | Không nên làm gì |
|---|---|---|
| Guard | `src/guard/` | Xử lý nghiệp vụ |
| Pipe | `src/pipes/validation.pipe.ts` | Truy vấn database |
| Controller | `modules/*/*.controller.ts` | Tính toán, viết SQL |
| Service | `modules/*/*.service.ts` | Biết về HTTP cookie, header (trừ `auth`) |
| Entity | `src/entities/` | Chứa logic |

**Vì sao chia lớp?** Mỗi lớp có một lý do để thay đổi. Đổi đường dẫn API thì chỉ sửa controller. Đổi cách tính phí ship thì chỉ sửa service.

**Module** gom controller, service và entity của một chủ đề. NestJS đọc module để biết cần tạo những gì, rồi tự đưa service vào constructor. Việc đó gọi là **dependency injection**: bạn khai báo *cần gì*, không tự `new`.

### 2.2. Kiến trúc frontend

| Thư mục | Chứa gì |
|---|---|
| `pages/` | Mỗi trang một thư mục, kèm component chỉ trang đó dùng |
| `components/` | Component dùng ở nhiều trang |
| `hooks/` | Dữ liệu dùng chung: giỏ hàng, đăng nhập |
| `api/` | Hàm gọi backend |
| `utils/` | Hàm tính toán thuần, không có giao diện |

Dữ liệu đi một chiều: **hook giữ dữ liệu → truyền xuống component qua props → component gọi hàm để xin thay đổi**.

### 2.3. Thiết kế database

20 bảng, chia theo nhóm:

```mermaid
erDiagram
  teams ||--o{ kit_designs : "có"
  seasons ||--o{ kit_designs : "thuộc mùa"
  competitions ||--o{ kit_designs : "thuộc giải"
  kit_designs ||--o{ products : "được bán thành"
  products ||--o{ product_variants : "có size, giá, kho"
  products ||--o{ product_images : "có"
  media_assets ||--o{ product_images : "là file của"
  users ||--o| carts : "có một"
  carts ||--o{ cart_items : "gồm"
  product_variants ||--o{ cart_items : ""
  users ||--o{ user_addresses : "có"
  users ||--o{ orders : "đặt"
  orders ||--o{ order_items : "gồm"
  orders ||--o| payments : "cần trả"
  payments ||--o{ payment_transactions : "nhận"
  order_items ||--o| reviews : "được đánh giá"
  users ||--o{ wishlists : "thích"
  products ||--o{ wishlists : ""
  users ||--o{ custom_designs : "thiết kế"
```

**Các quyết định quan trọng**

| Quyết định | Lý do |
|---|---|
| Giá và kho nằm ở `product_variants`, không ở `products` | Size M và L có thể khác giá, chắc chắn khác tồn kho |
| Tách `kit_designs` khỏi `products` | Một mẫu áo có thể tồn tại mà chưa bán |
| `order_items` sao chép tên và giá | Đơn cũ không được đổi khi sản phẩm đổi |
| `UNIQUE` cho `payment_transactions.reference` | SePay gửi lại webhook thì database tự chặn |
| `order_items.design` là một ô JSON | Bản sao màu và họa tiết lúc mua, không bao giờ cần tìm kiếm bên trong |
| `orders` lưu `coupon_code` bằng chữ | Đọc đơn cũ là biết đã dùng mã gì |
| `CHECK (stock_quantity >= 0)` | Lớp bảo vệ cuối nếu code có lỗi |

**Khái niệm cần nắm**

- **Khóa chính (PK)**: mã định danh một dòng.
- **Khóa ngoại (FK)**: trỏ tới dòng ở bảng khác. Database từ chối giá trị không tồn tại.
- **Index**: mục lục giúp tìm nhanh, đổi lại ghi chậm hơn một chút.
- **Transaction**: nhóm nhiều lệnh thành một. Hoặc tất cả thành công, hoặc không lệnh nào có hiệu lực.

**Bán trùng hàng.** Còn 1 áo, hai khách bấm mua cùng lúc:

```ts
// SAI: cả hai cùng đọc thấy còn 1, cả hai cùng trừ
const variant = await repo.findOne(...)
variant.stockQuantity -= 1
await repo.save(variant)
```

```sql
-- ĐÚNG: kiểm tra và trừ trong MỘT câu, database cho chạy lần lượt
UPDATE product_variants SET stock_quantity = stock_quantity - 1
WHERE id = 5 AND stock_quantity >= 1
```

Lỗi kiểu này gọi là **race condition**. Xem `deductStock` trong `orders.service.ts`.

### 2.4. Thiết kế API

Theo kiểu REST: **đường dẫn là danh từ, method là động từ**.

| Method | Ý nghĩa | Ví dụ |
|---|---|---|
| GET | Đọc | `GET /v1/api/products?page=1` |
| POST | Tạo | `POST /v1/api/orders` |
| PATCH | Sửa một phần | `PATCH /v1/api/user-addresses/5` |
| DELETE | Xóa | `DELETE /v1/api/wishlists/me/3` |

Mã trạng thái hay dùng:

| Mã | Nghĩa | Khi nào |
|---|---|---|
| 200, 201 | Thành công, đã tạo | |
| 400 | Dữ liệu sai | Thiếu trường, sai định dạng |
| 401 | Chưa biết bạn là ai | Chưa đăng nhập |
| 403 | Biết, nhưng không có quyền | Khách vào trang admin |
| 404 | Không tìm thấy | Kể cả khi đó là đồ của người khác |
| 409 | Xung đột | Trùng email, hết hàng |

Mọi response có cùng khuôn `{ status, code, data, message, timestamp }`, nên frontend chỉ cần một hàm xử lý chung. Danh sách API đầy đủ nằm ở `http://localhost:3000/docs` khi backend chạy.

**Đăng nhập** dùng hai token:

| | Access token | Refresh token |
|---|---|---|
| Để làm gì | Gửi kèm mỗi request | Xin access token mới |
| Sống bao lâu | Ngắn (`JWT_EXPIRES_IN`) | 30 ngày |
| Lưu ở đâu | Bộ nhớ của React | Cookie `HttpOnly`, JavaScript không đọc được |

Nếu access token bị lộ, nó sớm hết hạn. Phiên còn được lưu trong Redis nên đăng xuất có hiệu lực ngay.

## 3. Vì sao chọn công nghệ này

| Chọn | Lý do | Đánh đổi |
|---|---|---|
| NestJS | Có khuôn sẵn, dễ giữ code gọn khi lớn | Nhiều khái niệm phải học lúc đầu |
| PostgreSQL | Đơn hàng cần quan hệ và transaction chặt chẽ | Phải thiết kế bảng trước |
| Supabase | Khỏi tự cài và sao lưu máy chủ | Ở xa: mỗi truy vấn tốn thêm thời gian đi lại |
| Redis | Rất nhanh, dữ liệu tự hết hạn | Thêm một dịch vụ phải chạy |
| Một backend duy nhất | Đơn giản, dễ sửa lỗi | Chưa cần microservices ở quy mô này |

## 4. Lỗi người mới hay gặp

- Kiểm tra quyền chỉ ở frontend. Ẩn nút không ngăn được ai gọi thẳng API.
- Nhận `userId` hoặc giá tiền từ client. Luôn lấy `userId` từ token và giá từ database.
- Lưu tiền bằng `float`. `0.1 + 0.2` không bằng `0.3`. Hãy dùng `DECIMAL`.

## 5. Tự kiểm tra

1. Kiểm tra "khách có phải admin không" nằm ở lớp nào?
2. Vì sao xem địa chỉ của người khác trả 404 thay vì 403?
3. Tạo đơn gồm trừ kho, lưu đơn, xóa giỏ. Vì sao phải nằm trong một transaction?

<details>
<summary>Gợi ý trả lời</summary>

1. Guard, cụ thể là `RolesGuard`.
2. Trả 403 là thừa nhận địa chỉ đó có tồn tại. 404 không tiết lộ gì.
3. Nếu lỗi giữa chừng, có thể kho đã trừ mà không có đơn nào.

</details>

Tiếp theo: [Giai đoạn 5](05-setup.md).
