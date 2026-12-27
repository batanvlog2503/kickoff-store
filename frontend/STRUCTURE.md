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
  App.tsx             Giữ state dùng chung, chọn trang theo URL
  api/                Gọi backend
  config/             Biến môi trường
  types/              Kiểu dữ liệu
  mocks/              Nội dung cố định: ảnh trang trí, trang thông tin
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
| `session.ts` | Giữ access token, tự làm mới khi hết hạn |
| `products.ts` | Lấy sản phẩm và đổi sang kiểu `Product` của giao diện |
| `auth.ts`, `account.ts` | Đăng nhập, hồ sơ, địa chỉ, yêu thích, đánh giá |
| `cart.ts`, `orders.ts` | Giỏ hàng, đơn hàng, chuyển khoản |
| `coupons.ts`, `designs.ts` | Mã giảm giá, áo tự thiết kế |
| `admin.ts` | API chỉ dành cho admin |

### config, types, utils

| File | Việc làm |
|---|---|
| `config/env.ts` | `API_URL`, đọc từ `VITE_API_URL` |
| `types/navigation.ts` | `Page`: tên các màn hình, `pagePaths`: URL của từng màn |
| `types/user.ts`, `types/order.ts` | Người dùng, địa chỉ, đơn hàng |
| `types/product.ts` | `Product`, `Variant`, `CartItem` |
| `types/design.ts` | Màu, họa tiết của áo tự thiết kế |
| `utils/format.ts` | `formatPrice` (VND), `formatDate` |
| `utils/cartTotals.ts` | Phí ship để hiển thị |
| `utils/validate.ts` | `isEmail`, `isEmpty` |
| `utils/productOptions.ts` | Tìm size còn hàng, lựa chọn mặc định |
| `utils/orderStatus.ts` | Đơn được chuyển sang trạng thái nào |
| `utils/slug.ts` | Đổi tên áo thành đường dẫn |

### mocks/ — nội dung cố định

| File | Việc làm |
|---|---|
| `collections.ts` | Các bộ sưu tập ở trang chủ |
| `photos.ts` | Ảnh lớn trang trí |
| `info.ts` | Nội dung các trang `/info/...` |

### hooks/ — state dùng chung

| File | Việc làm |
|---|---|
| `useAuth.ts` | Người đang đăng nhập, khôi phục phiên khi F5 |
| `useProducts.ts` | Tất cả sản phẩm đang bán |
| `useCart.ts`, `useWishlist.ts` | Giỏ hàng, yêu thích (lưu ở backend) |
| `useProductChoice.ts` | Phiên bản và size khách đang chọn |
| `useLoad.ts` | Tải dữ liệu cho một màn, kèm lỗi |

### components/ — dùng ở nhiều trang

| File | Việc làm |
|---|---|
| `common/Icon.tsx` | Các biểu tượng SVG |
| `common/EmptyState.tsx` | Màn hình trống |
| `common/PageMessage.tsx`, `common/Toast.tsx` | Thông báo, báo lỗi |
| `common/Loading.tsx`, `common/Spinner.tsx` | Vòng xoay đang tải |
| `common/LoadingBar.tsx` | Vạch đỏ trên cùng khi chờ backend, đếm ở `utils/loadingStatus.ts` |
| `product/ProductsLoading.tsx` | Khung xám giữ chỗ khi đang tải áo |
| `common/VerifyEmailNotice.tsx` | Khung nhắc xác nhận email |
| `common/AddressForm.tsx` | Form địa chỉ |
| `common/Pager.tsx` | Nút chuyển trang |
| `common/OrderLine.tsx` | Một món trong đơn hàng |
| `common/QuantityStepper.tsx` | Nút tăng giảm số lượng |
| `common/FormField.tsx` | Ô nhập kèm dòng báo lỗi |
| `layout/Header.tsx` | Thanh khuyến mãi, logo, menu, icon giỏ hàng |
| `layout/Footer.tsx` | Chân trang |
| `layout/NewsletterForm.tsx` | Ô mời đăng ký thành viên |
| `product/ProductCard.tsx` | Thẻ sản phẩm |
| `product/QuickView.tsx` | Hộp xem nhanh |
| `product/VersionPicker.tsx` | Chọn phiên bản áo |
| `product/SizeGuide.tsx` | Bảng size |
| `product/JerseyPreview.tsx`, `JerseyPattern.tsx` | Vẽ áo tự thiết kế bằng SVG |

### pages/ — mỗi màn một thư mục

| File | Việc làm |
|---|---|
| `home/HomePage.tsx` | Ghép các khối của trang chủ |
| `home/HeroSection.tsx` | Ảnh lớn đầu trang |
| `home/CollectionsSection.tsx` | Bộ sưu tập nổi bật |
| `home/DiscoverySection.tsx` | Lưới 16 sản phẩm |
| `home/TrendingSection.tsx` | 4 sản phẩm nổi bật |
| `home/StorySection.tsx` | Câu chuyện thương hiệu |
| `home/ServiceStrip.tsx` | 4 cam kết dịch vụ |
| `shop/ShopPage.tsx` | Trang cửa hàng, giữ state tìm kiếm và bộ lọc |
| `shop/CatalogToolbar.tsx` | Ô tìm kiếm và sắp xếp |
| `shop/FilterSidebar.tsx` | Cột bộ lọc bên trái |
| `shop/filterOptions.ts` | Danh sách lựa chọn lọc và sắp xếp |
| `shop/filterProducts.ts` | Logic tìm, lọc, sắp xếp |
| `product/ProductDetailPage.tsx` | Tìm áo theo id trên URL |
| `product/ProductPanel.tsx` | Cột bên phải, giữ các lựa chọn của khách |
| `product/ProductGallery.tsx` | Ảnh bên trái |
| `product/RelatedProducts.tsx` | Các áo khác cùng đội |
| `product/ProductReviews.tsx` | Đánh giá của khách |
| `product/SizePicker.tsx` | Chọn size |
| `product/CustomPrintFields.tsx` | Ô nhập tên và số in |
| `product/ProductAccordions.tsx` | Các mục bấm để mở ở cuối trang |
| `custom/CustomPage.tsx` | Trang tự thiết kế áo, giữ state |
| `custom/DesignControls.tsx` | Chọn họa tiết, màu, tên và số |
| `custom/SavedDesigns.tsx` | Các thiết kế đã lưu |
| `cart/CartPage.tsx` | Giỏ hàng |
| `cart/CartItemRow.tsx` | Một dòng sản phẩm trong giỏ |
| `cart/CartSummary.tsx` | Tóm tắt tiền |
| `cart/SummaryItems.tsx` | Danh sách ngắn các món trong Order Summary |
| `cart/FreeDeliveryBar.tsx` | Thanh "còn mua bao nhiêu thì miễn phí ship" |
| `checkout/CheckoutPage.tsx` | Thanh toán |
| `checkout/CheckoutForm.tsx` | Form thanh toán |
| `checkout/CouponForm.tsx` | Ô nhập mã giảm giá |
| `checkout/CouponList.tsx` | Các mã đang có, bấm là dùng |
| `order/OrderPage.tsx` | Chi tiết đơn: hủy, chuyển khoản, đánh giá |
| `auth/LoginPage.tsx` | Đăng nhập, đăng ký |
| `auth/ForgotPasswordPage.tsx`, `ResetPasswordPage.tsx` | Quên và đặt lại mật khẩu |
| `auth/VerifyEmailPage.tsx` | Mở từ link trong thư xác nhận email |
| `auth/AuthField.tsx` | Ô nhập có nhãn và báo lỗi |
| `auth/PasswordInput.tsx` | Ô mật khẩu có nút hiện, ẩn |
| `auth/GoogleButton.tsx` | Nút đăng nhập Google, tải bằng `utils/googleScript.ts` |
| `auth/validateAuth.ts` | Kiểm tra form đăng nhập |
| `account/ProfilePage.tsx` | Hồ sơ, nội dung của mục đang mở |
| `account/ProfileMenu.tsx` | Menu bên trái: các mục, nút đăng xuất |
| `account/tabs/` | Nội dung từng mục của hồ sơ |
| `account/WishlistPage.tsx` | Danh sách yêu thích |
| `admin/DashboardPage.tsx` | Trang quản trị, mở mục theo URL `?tab=` |
| `admin/AdminNav.tsx`, `adminTabs.ts` | Menu bên trái, danh sách mục |
| `admin/tabs/` | Nội dung từng mục quản trị |
| `admin/overview/` | Ô số liệu, biểu đồ, đơn chờ xác nhận |
| `admin/orders/` | Dòng đơn hàng, ô chọn trạng thái |
| `admin/products/` | Sửa giá, kho, ảnh của một áo |
| `admin/common/` | Nhãn màu, nút lọc, ô nhập dùng chung |
| `info/InfoPage.tsx` | Giao hàng, liên hệ, FAQs, câu chuyện |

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
| `forms.css` | Báo lỗi dưới ô nhập |
| `account-tabs.css`, `admin-tables.css` | Các mục hồ sơ, bảng quản trị |
| `shared.css`, `order.css`, `admin-products.css` | Thông báo, đơn hàng, sửa sản phẩm |
| `custom.css` | Tự thiết kế áo, ô nhập mã giảm giá |
| `info.css` | Trang thông tin, bảng size |
| `responsive.css`, `responsive-catalog.css` | Giao diện điện thoại và máy tính bảng |

## 4. Tạo file mới thì để đâu?

| Bạn cần | Để ở |
|---|---|
| Màn hình mới | `pages/<ten>/<Ten>Page.tsx`, rồi thêm một `<Route>` trong `App.tsx` |
| Mảnh giao diện chỉ một trang dùng | Thư mục của trang đó |
| Mảnh giao diện từ hai trang trở lên dùng | `components/` |
| Gọi một nhóm API mới | `api/<nhom>.ts`, ví dụ `auth.ts`, `cart.ts` |
| State nhiều trang cùng cần | `hooks/use<Ten>.ts` |

## 5. Dữ liệu đi thế nào

```
Trang  →  hook  →  api/  →  Backend NestJS
```

Backend phải đang chạy ở cổng 3000. Giải thích chi tiết: `docs/07-integration.md`.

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