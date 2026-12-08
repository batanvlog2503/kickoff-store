# Cấu trúc thư mục frontend

## 1. Nhìn tổng thể

```
frontend/
  index.html          Trang HTML gốc, React gắn vào <div id="root">
  package.json        Thư viện và các lệnh npm
  vite.config.ts      Cấu hình Vite: cổng 5173, plugin React và Tailwind
  tsconfig*.json      Cấu hình TypeScript
  .oxlintrc.json      Cấu hình kiểm tra code (npm run lint)
  .env.example        Mẫu biến môi trường, copy thành .env nếu cần đổi
  public/             File tĩnh, giữ nguyên tên khi build (favicon)
  src/                Code của bạn
  dist/               Kết quả build, không sửa tay
  node_modules/       Thư viện, không sửa tay
  backup-api/         Bản cũ có trang nối API, để tham khảo
```

## 2. Thư mục src

```
src/
  main.tsx            Điểm bắt đầu: nạp CSS và hiển thị <App />
  App.tsx             Giữ trang đang xem, chọn màn hình để hiển thị
  api/                Gọi backend
  config/             Biến môi trường
  types/              Kiểu dữ liệu
  mocks/              Dữ liệu giả
  hooks/              State dùng chung
  utils/              Hàm tiện ích
  components/         Mảnh giao diện dùng ở nhiều trang
  pages/              Các màn hình
  styles/             CSS
```

## 3. Giải thích từng file

### api/ — nơi duy nhất gọi backend

| File | Việc làm |
|---|---|
| `client.ts` | `apiGet`, `apiPost`, `apiPut`, `apiPatch`, `apiDelete`: gọi backend, trả về `data`, lỗi thì ném `ApiError` |
| `errors.ts` | `ApiError` và `getError`: đổi mọi lỗi thành `{ status, code, message, errors }` |
| `products.ts` | `getProducts`, `getProductBySlug`, `getVariants`, `getImages` và kiểu dữ liệu API |

### config, types, utils

| File | Việc làm |
|---|---|
| `config/env.ts` | `API_URL`, đọc từ `VITE_API_URL` |
| `types/navigation.ts` | `Page`: tên các màn hình |
| `types/product.ts` | `Product`, `CartItem` của bản demo (khác kiểu trong `api/`) |
| `utils/format.ts` | `formatPrice`: định dạng tiền VND |

### mocks/ — dữ liệu giả

| File | Việc làm |
|---|---|
| `products.ts` | Danh sách sản phẩm. Muốn đổi tên, giá, ảnh thì sửa ở đây |
| `collections.ts` | Các bộ sưu tập ở trang chủ |
| `photos.ts` | Ảnh lớn trang trí |

### hooks/ — state dùng chung

| File | Việc làm |
|---|---|
| `useCart.ts` | Giỏ hàng: `items`, `count`, `add`, `updateQty`, `remove` |
| `useWishlist.ts` | Yêu thích: `ids`, `toggle` |

### components/ — dùng ở nhiều trang

| File | Việc làm |
|---|---|
| `common/Icon.tsx` | Các biểu tượng SVG |
| `common/EmptyState.tsx` | Màn hình trống |
| `common/QuantityStepper.tsx` | Nút tăng giảm số lượng |
| `layout/Header.tsx` | Thanh khuyến mãi, logo, menu, icon giỏ hàng |
| `layout/Footer.tsx` | Chân trang |
| `product/ProductCard.tsx` | Thẻ sản phẩm |
| `product/QuickView.tsx` | Hộp xem nhanh |

### pages/ — mỗi màn một thư mục

| File | Việc làm |
|---|---|
| `home/HomePage.tsx` | Ghép các khối của trang chủ |
| `home/HeroSection.tsx` | Ảnh lớn đầu trang |
| `home/CollectionsSection.tsx` | Bộ sưu tập nổi bật |
| `home/DiscoverySection.tsx` | Lưới tất cả sản phẩm |
| `home/TrendingSection.tsx` | 4 sản phẩm bán chạy |
| `home/StorySection.tsx` | Câu chuyện thương hiệu |
| `home/ServiceStrip.tsx` | 4 cam kết dịch vụ |
| `shop/ShopPage.tsx` | Trang cửa hàng, giữ state tìm kiếm và bộ lọc |
| `shop/CatalogToolbar.tsx` | Ô tìm kiếm và sắp xếp |
| `shop/FilterSidebar.tsx` | Cột bộ lọc bên trái |
| `shop/filterOptions.ts` | Danh sách lựa chọn lọc và sắp xếp |
| `shop/filterProducts.ts` | Logic tìm, lọc, sắp xếp |
| `product/ProductDetailPage.tsx` | Chi tiết sản phẩm |
| `cart/CartPage.tsx` | Giỏ hàng |
| `cart/CartItemRow.tsx` | Một dòng sản phẩm trong giỏ |
| `cart/CartSummary.tsx` | Tóm tắt tiền |
| `checkout/CheckoutPage.tsx` | Thanh toán |
| `auth/LoginPage.tsx` | Đăng nhập, đăng ký |
| `account/ProfilePage.tsx` | Hồ sơ |
| `account/WishlistPage.tsx` | Danh sách yêu thích |
| `admin/DashboardPage.tsx` | Trang quản trị |

### styles/ — CSS

`index.css` nạp font, Tailwind rồi import các file còn lại. **Đừng đảo thứ tự import**, file sau ghi đè file trước.

| File | Phần giao diện |
|---|---|
| `base.css` | Màu chung (`--red`, `--black`), font, reset |
| `header.css`, `footer.css` | Đầu và chân trang |
| `home.css`, `story.css`, `discovery.css` | Trang chủ |
| `product-card.css` | Thẻ sản phẩm |
| `shop.css`, `catalog.css` | Cửa hàng |
| `product-detail.css`, `stock.css` | Chi tiết sản phẩm, trạng thái còn hàng |
| `cart.css`, `checkout.css`, `empty-state.css` | Giỏ hàng, thanh toán, màn trống |
| `auth.css`, `profile.css`, `admin.css` | Đăng nhập, hồ sơ, quản trị |
| `quick-view.css` | Hộp xem nhanh |
| `responsive.css`, `responsive-catalog.css` | Giao diện điện thoại và máy tính bảng |

## 4. Tạo file mới thì để đâu?

| Bạn cần | Để ở |
|---|---|
| Màn hình mới | `pages/<ten>/<Ten>Page.tsx`, rồi khai báo trong `App.tsx` |
| Mảnh giao diện chỉ một trang dùng | Thư mục của trang đó |
| Mảnh giao diện từ hai trang trở lên dùng | `components/` |
| Gọi một nhóm API mới | `api/<nhom>.ts`, ví dụ `auth.ts`, `cart.ts` |
| State nhiều trang cùng cần | `hooks/use<Ten>.ts` |

## 5. Khi tích hợp API

Hiện giao diện chạy bằng `mocks/`, **chưa gọi `api/`**.

```
Trang  →  hook  →  api/  →  Backend NestJS
```

1. Thêm router để URL đổi theo trang (cần cho `/products/:slug`).
2. Cửa hàng và chi tiết: gọi `api/products.ts` thay cho `mocks/products.ts`.
3. Đăng nhập: thêm `api/auth.ts`, và thêm POST, PATCH, DELETE vào `client.ts`.
4. Giỏ hàng: thêm `api/cart.ts`, sửa bên trong `useCart.ts`.

Dữ liệu backend khác dữ liệu giả: giá nằm ở biến thể, ảnh lấy từ API riêng, `id` là chuỗi. Vì vậy cần sửa cả `types/` và những trang dùng các trường đó.

## 6. Lệnh

```bash
npm run dev      # chạy ở http://localhost:5173
npm run build    # kiểm tra kiểu và build
npm run lint     # kiểm tra code
```


┌─────────┬────────────────────────────┬─────────────────────┐
│  Lệnh   │           Làm gì           │    Khi nào dùng     │
├─────────┼────────────────────────────┼─────────────────────┤
│ npm run │ Chạy server để xem web,    │ Hằng ngày khi đang  │
│  dev    │ sửa code là trình duyệt tự │ code                │
│         │  cập nhật                  │                     │
├─────────┼────────────────────────────┼─────────────────────┤
│ npm run │ Kiểm tra kiểu TypeScript,  │ Trước khi deploy,   │
│  build  │ rồi đóng gói web vào dist/ │ hoặc để chắc không  │
│         │                            │ lỗi kiểu            │
├─────────┼────────────────────────────┼─────────────────────┤
│ npm run │ Soát code tìm lỗi hay gặp, │ Trước khi commit    │
│  lint   │  không chạy web            │                     │
└─────────┴────────────────────────────┴─────────────────────┘

dev chạy liên tục, dừng bằng Ctrl+C. Nó không kiểm tra kiểu, nên web vẫn có thể hiện dù TypeScript đang sai.

build chạy xong rồi tự thoát. Bên trong là tsc -b && vite build: kiểm tra kiểu trước, sai thì dừng, không đóng gói.

const price: number = 'abc'   // dev: vẫn chạy   |   build: báo lỗi

Thư mục dist/ là thứ bạn đem lên server thật, đã được nén cho nhẹ.

lint (dùng oxlint) tìm những chỗ code chạy được nhưng dễ sinh lỗi:

import { useState } from 'react'     // import mà không dùng

{items.map((x) => <li>{x}</li>)}     // thiếu key

Thói quen nên có: code thì mở dev; xong một phần thì chạy lint và build, cả hai sạch rồi mới commit.