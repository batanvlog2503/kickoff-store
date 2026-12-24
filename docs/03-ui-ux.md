# Giai đoạn 3: Thiết kế UI/UX

## 1. Giai đoạn này là gì, vì sao cần

- **UX** (trải nghiệm): người dùng đi qua những bước nào, có dễ không.
- **UI** (giao diện): các bước đó trông ra sao: màu, chữ, khoảng cách.

Một nút đẹp đặt sai chỗ là UI tốt, UX kém. Vì vậy ta đi từ khung xương tới lớp da:

```mermaid
flowchart LR
  A[Sitemap<br/>có những trang nào] --> B[Wireframe<br/>trang có những khối nào]
  B --> C[Design system<br/>màu, chữ, nút dùng chung]
  C --> D[Figma<br/>bản vẽ hoàn chỉnh]
  D --> E[React component]
```

Kéo một khối trong Figma mất vài giây. Đổi bố cục khi đã code thì phải sửa JSX, CSS và cả phần responsive.

## 2. Áp dụng vào KickOff Store

### 2.1. Sitemap

Mỗi trang dưới đây là một `<Route>` trong `frontend/src/App.tsx`.

```mermaid
flowchart TD
  home["/ Trang chủ"] --> shop["/shop Cửa hàng"]
  shop --> product["/products/:id Chi tiết"]
  product --> cart["/cart Giỏ hàng"]
  cart --> checkout["/checkout Thanh toán"]
  home --> login["/login Đăng nhập"]
  login --> profile["/profile Hồ sơ"]
  home --> wishlist["/wishlist Yêu thích"]
  home --> info["/info/:slug Thông tin"]
  admin["/admin Quản trị"]
```

Đường quan trọng nhất là **trang chủ → cửa hàng → chi tiết → giỏ → thanh toán**. Mỗi bước thêm vào là một chỗ khách có thể bỏ đi, nên hãy giữ nó ngắn.

### 2.2. Wireframe

Wireframe chỉ dùng khung và chữ, cố ý **không có màu**, để mọi người bàn về bố cục thay vì bàn về màu.

Trang chi tiết sản phẩm:

```
+--------------------------------------------------+
| LOGO      Home  Shop  Clubs ...     tìm  giỏ      |  Header
+------------------------------+-------------------+
|  +----------+ +----------+   |  Tên áo           |
|  |  FRONT   | | ON BODY  |   |  Giá, tình trạng  |
|  +----------+ +----------+   |  [FAN][PLAYER]    |  VersionPicker
|  +----------+ +----------+   |  [S][M][L][XL]    |  SizePicker
|  |  DETAIL  | |   BACK   |   |  Tên in, số in    |  CustomPrintFields
|  +----------+ +----------+   |  [ THÊM VÀO GIỎ ] |
|        ProductGallery        |   ProductPanel    |
+------------------------------+-------------------+
```

Nhìn bên phải bạn thấy tên component. **Mỗi khối trong wireframe thường thành một component React.** Đây là cách trả lời câu "nên tách component thế nào".

### 2.3. Design system

Design system là bộ quy tắc dùng chung để các trang trông cùng một nhà.

| Thành phần | Giá trị | Khai báo ở |
|---|---|---|
| Đỏ nhấn | `#e21b2d` | `--red` trong `styles/base.css` |
| Đen | `#101010` | `--black` |
| Nền nhạt | `#f4f4f2` | `--soft` |
| Chữ tiêu đề | Barlow Condensed, rất đậm | `styles/index.css` |
| Chữ nội dung | DM Sans | `styles/base.css` |
| Nút chính | `.btn.red-btn` | `styles/home.css` |
| Nút phụ | `.btn.dark` | `styles/home.css` |
| Mốc responsive | 1200, 1100, 800, 480 px | `styles/responsive*.css` |

`--red` là **biến CSS**. Dùng `color: var(--red)` ở nhiều nơi thì muốn đổi màu thương hiệu chỉ cần sửa một dòng.

Màu đỏ chỉ dành cho việc cần chú ý: nút mua, lỗi, số lượng trong giỏ. Nếu mọi thứ đều đỏ thì không còn gì nổi bật.

### 2.4. Từ Figma sang React

Bản thiết kế là file Figma Make "KICKOFF STORE Football Shop". Các bước chuyển:

1. Liệt kê các trang, tạo thư mục trong `src/pages/`.
2. Khối nào xuất hiện ở **từ hai trang trở lên** thì để ở `src/components/`. Ví dụ `ProductCard`.
3. Dựng giao diện với dữ liệu giả trong `src/mocks/`.
4. Thêm phần tương tác bằng `useState`.
5. Kiểm tra ở cỡ điện thoại.

Dữ liệu giả giúp làm giao diện mà không phải chờ backend. Đổi lại, phải nhớ thay nó ở giai đoạn 7.

### 2.5. Trạng thái cần thiết kế cho mỗi màn

| Trạng thái | Ví dụ | Đã có? |
|---|---|---|
| Có dữ liệu | Danh sách áo | Có |
| Trống | `EmptyState` khi giỏ trống | Có |
| Lỗi nhập liệu | Dòng đỏ dưới ô, trong `FormField` | Có |
| Đang tải | Khung chờ khi gọi API | Có, thêm ở giai đoạn 7 (`PageMessage.tsx`) |
| Lỗi mạng | "Không kết nối được máy chủ" | Có, thêm ở giai đoạn 7 (`PageMessage.tsx`) |

Hai dòng cuối chỉ có từ giai đoạn 7, vì dữ liệu giả luôn có ngay và không bao giờ lỗi. Dữ liệu thật thì khác.

## 3. Vì sao làm theo cách này

- **Vì sao tách CSS thành nhiều file?** Mỗi file một phần giao diện nên dễ tìm. Cái giá là phải giữ đúng thứ tự import trong `styles/index.css`, vì file sau ghi đè file trước.
- **Vì sao dùng hộp xem nhanh?** Khách xem lướt mà không mất vị trí đang cuộn trong danh sách.

### Điểm yếu của thiết kế hiện tại

Nhiều chữ chỉ 7–10 px, khó đọc, nhất là trên điện thoại. Mức dễ chịu cho nội dung là khoảng 14–16 px. Code đang giữ đúng Figma, nhưng khi rảnh bạn nên tăng cỡ chữ.

## 4. Lỗi người mới hay gặp

- Chọn màu trước khi biết trang có những khối nào.
- Chỉ xem trên màn hình máy tính.
- Gõ thẳng mã màu ở khắp nơi thay vì dùng biến.
- Quên trạng thái trống, đang tải và lỗi.

## 5. Tự kiểm tra

1. Vì sao wireframe không nên có màu?
2. `ProductCard` ở `components/` còn `SizePicker` ở `pages/product/`. Vì sao?
3. Vẽ wireframe cho phần đánh giá sản phẩm (FR-14), gồm cả lúc chưa có đánh giá nào.

<details>
<summary>Gợi ý trả lời</summary>

1. Để góp ý tập trung vào bố cục và thứ tự thông tin.
2. `ProductCard` dùng ở trang chủ, cửa hàng, yêu thích. `SizePicker` chỉ dùng ở trang chi tiết.
3. Cần có: điểm trung bình, danh sách đánh giá, câu "Chưa có đánh giá", và form chỉ hiện với người đã mua.

</details>

Tiếp theo: [Giai đoạn 4](04-architecture.md) thiết kế phần người dùng không nhìn thấy.
