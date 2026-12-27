# Hướng dẫn đọc code frontend

File này trả lời bốn câu cho từng chức năng: **làm gì, nằm ở file nào, xử lý theo thứ tự nào, vì sao viết như vậy**.

Đọc cùng: [HUONG-DAN-BACKEND.md](HUONG-DAN-BACKEND.md) (phần xử lý thật), [frontend/STRUCTURE.md](frontend/STRUCTURE.md) (từng file một), [HUONG-DAN-CHAY.md](HUONG-DAN-CHAY.md) (cách chạy).

Đường dẫn bên dưới tính từ `frontend/src/`.

**Mục lục**

1. [Dùng công nghệ gì](#1-dùng-công-nghệ-gì)
2. [Dữ liệu đi thế nào](#2-dữ-liệu-đi-thế-nào)
3. [Bảng tra: chức năng nào ở file nào](#3-bảng-tra-chức-năng-nào-ở-file-nào)
4. [App.tsx: khung của cả web](#4-apptsx-khung-của-cả-web)
5. [api/: nơi duy nhất gọi backend](#5-api-nơi-duy-nhất-gọi-backend)
6. [hooks/: dữ liệu dùng chung](#6-hooks-dữ-liệu-dùng-chung)
7. [Đăng nhập, giữ đăng nhập](#7-đăng-nhập-giữ-đăng-nhập)
8. [Cửa hàng: tìm, lọc, sắp xếp](#8-cửa-hàng-tìm-lọc-sắp-xếp)
9. [Chi tiết áo, thêm vào giỏ](#9-chi-tiết-áo-thêm-vào-giỏ)
10. [Giỏ hàng](#10-giỏ-hàng)
11. [Thanh toán và idempotency key](#11-thanh-toán-và-idempotency-key)
12. [Đơn hàng, chờ chuyển khoản](#12-đơn-hàng-chờ-chuyển-khoản)
13. [Tự thiết kế áo](#13-tự-thiết-kế-áo)
14. [Trang quản trị](#14-trang-quản-trị)
15. [Hiệu ứng loading và báo lỗi](#15-hiệu-ứng-loading-và-báo-lỗi)
16. [CSS](#16-css)
17. [Những quy tắc lặp lại khắp code](#17-những-quy-tắc-lặp-lại-khắp-code)
18. [Chỗ còn thiếu](#18-chỗ-còn-thiếu)
19. [Nên đọc code theo thứ tự nào](#19-nên-đọc-code-theo-thứ-tự-nào)

## 1. Dùng công nghệ gì

| Công nghệ | Dùng để | Vì sao |
|---|---|---|
| React | Vẽ giao diện từ dữ liệu | Dữ liệu đổi thì màn hình tự đổi theo |
| TypeScript | Kiểm tra kiểu | Gõ sai tên trường là báo ngay lúc viết |
| Vite | Chạy thử, đóng gói | Sửa code là trình duyệt cập nhật ngay |
| React Router | Mỗi trang một URL | F5, nút quay lại và gửi link cho bạn bè đều đúng |
| CSS thường, Tailwind | Giao diện | Màu và cỡ chữ chung nằm ở `styles/base.css` |
| `fetch` | Gọi API | Có sẵn trong trình duyệt, không cần thêm thư viện |

**Vì sao không dùng Redux hay React Query?** Dữ liệu dùng chung chỉ có bốn thứ: người dùng, giỏ hàng, sản phẩm, yêu thích. Bốn hook tự viết là đủ và dễ hiểu hơn khi mới học.

## 2. Dữ liệu đi thế nào

```mermaid
flowchart LR
  A[Trang<br/>pages/] --> B[Hook<br/>hooks/]
  B --> C[Nhóm API<br/>api/cart.ts...]
  C --> D[client.ts]
  D --> E[Backend]
  E --> D --> C --> B --> A
```

Mỗi tầng một việc:

| Tầng | Lo việc gì | Không làm gì |
|---|---|---|
| `pages/` | Hiện ra, nhận cú bấm | Không gọi `fetch` |
| `hooks/` | Giữ dữ liệu | Không có HTML |
| `api/` | Biết đường dẫn và kiểu dữ liệu | Không giữ dữ liệu |
| `client.ts` | Gắn token, đọc lỗi | Không biết gì về áo hay đơn |

Backend đổi đường dẫn thì chỉ sửa trong `api/`. Đổi giao diện thì chỉ sửa trong `pages/`.

## 3. Bảng tra: chức năng nào ở file nào

| Chức năng | URL | File chính |
|---|---|---|
| Trang chủ | `/` | `pages/home/HomePage.tsx` |
| Cửa hàng, tìm, lọc | `/shop` | `pages/shop/ShopPage.tsx`, `filterProducts.ts` |
| Chi tiết áo | `/products/:id` | `pages/product/ProductDetailPage.tsx`, `ProductPanel.tsx` |
| Xem nhanh | | `components/product/QuickView.tsx` |
| Tự thiết kế áo | `/custom` | `pages/custom/CustomPage.tsx` |
| Giỏ hàng | `/cart` | `pages/cart/CartPage.tsx`, `CartSummary.tsx` |
| Thanh toán | `/checkout` | `pages/checkout/CheckoutPage.tsx`, `CheckoutForm.tsx` |
| Mã giảm giá | `/checkout` | `pages/checkout/CouponForm.tsx`, `CouponList.tsx` |
| Chống đặt trùng | `/checkout` | `CheckoutForm.tsx`, `api/client.ts` |
| Đơn hàng, mã QR | `/orders/:id` | `pages/order/OrderPage.tsx`, `BankPayment.tsx` |
| Đánh giá | `/orders/:id` | `pages/order/ReviewForm.tsx` |
| Đăng nhập, đăng ký | `/login` | `pages/auth/LoginPage.tsx`, `validateAuth.ts` |
| Đăng nhập Google | `/login` | `pages/auth/GoogleButton.tsx`, `utils/googleScript.ts` |
| Xác nhận email | `/verify-email` | `pages/auth/VerifyEmailPage.tsx`, `components/common/VerifyEmailNotice.tsx` |
| Quên mật khẩu | `/forgot-password`, `/reset-password` | `pages/auth/` |
| Yêu thích | `/wishlist` | `pages/account/WishlistPage.tsx` |
| Hồ sơ | `/profile` | `pages/account/ProfilePage.tsx`, `tabs/` |
| Quản trị | `/admin?tab=...` | `pages/admin/DashboardPage.tsx`, `tabs/` |
| Trang thông tin | `/info/:slug` | `pages/info/InfoPage.tsx` |

## 4. App.tsx: khung của cả web

`main.tsx` chỉ gắn `<App />` vào trang. `App.tsx` làm ba việc:

**1. Giữ dữ liệu nhiều trang cùng cần**, rồi truyền xuống bằng props:

```tsx
const { products, loading, error, reload } = useProducts()
const auth = useAuth()
const cart = useCart(userId)
const wishlist = useWishlist(userId)
```

Để ở đây vì Header cần số món trong giỏ, trang giỏ và trang thanh toán cũng cần đúng giỏ đó. Mỗi trang tự tải thì các con số lệch nhau.

**2. Chọn trang theo URL** bằng `<Routes>`.

**3. Ba hàm gác cửa:**

| Hàm | Việc |
|---|---|
| `withProducts(trang)` | Sản phẩm chưa tải xong thì hiện loading, lỗi thì hiện nút thử lại |
| `forMember(trang)` | Chưa đăng nhập thì chuyển sang `/login`, xong thì quay lại đúng trang |
| `runForMember(việc)` | Chạy một việc cần đăng nhập, lỗi thì hiện thông báo |

**Giấu nút admin có phải bảo mật không?** Không. Code frontend nằm trên máy khách, ai cũng sửa được. Chặn thật là `RolesGuard` ở backend. Giao diện chỉ giấu cho gọn.

## 5. api/: nơi duy nhất gọi backend

Mọi request đi qua `client.ts`, theo ba bước:

1. Gửi request, kèm token nếu đã đăng nhập. Bị 401 (token hết hạn) thì xin token mới rồi gửi lại **đúng một lần**.
2. Đọc JSON.
3. Backend báo lỗi thì ném `ApiError`.

| Hàm | Dùng khi |
|---|---|
| `apiGet`, `apiPost`, `apiPut`, `apiPatch`, `apiDelete` | Bình thường, có vạch đỏ đang tải |
| `apiGetQuiet`, `apiPostQuiet` | Tự hỏi lại vài giây một lần, không hiện vạch đỏ |
| `apiPostOnce` | Gửi kèm idempotency key, dùng khi đặt hàng |

Nhờ vậy gọi một API mới chỉ cần một dòng:

```ts
export const getAvailableCoupons = () => apiGet<AvailableCoupon[]>('/coupons/available')
```

`errors.ts` đổi mọi lỗi về cùng một dạng. Trang chỉ cần `getError(failure).message` là có câu để hiện.

`products.ts` có `toProduct`: đổi dữ liệu backend sang dạng giao diện cần. Backend đổi tên trường thì sửa đúng một hàm.

## 6. hooks/: dữ liệu dùng chung

| Hook | Giữ gì | Điều cần để ý |
|---|---|---|
| `useAuth` | Người đang đăng nhập | `ready` là `false` khi đang khôi phục phiên, lúc đó chưa được kết luận là "chưa đăng nhập" |
| `useProducts` | Mọi áo đang bán | Tải một lần khi mở web. `PAGE_SIZE` trong `api/products.ts` phải bằng `SHOP_PAGE_SIZE` của backend |
| `useCart` | Giỏ hàng | Nhận lại giỏ mới từ backend sau mỗi thao tác, không tự cộng |
| `useWishlist` | Id các áo yêu thích | |
| `useProductChoice` | Phiên bản, size đang chọn | Đổi phiên bản mà size hết hàng thì tự chuyển size |
| `useLoad` | Dữ liệu của một màn hình | Dùng cho hầu hết các trang còn lại |

### useLoad

```tsx
const { data: order, error, reload } = useLoad(() => getMyOrder(id), id)
```

Tham số thứ hai là **key**: key đổi thì tải lại. Bên trong có số thứ tự `lastRequest`. Khách bấm sang trang 2 rồi trang 3, trang 2 trả lời trễ hơn thì kết quả đó bị bỏ, không đè lên trang 3. Lỗi loại này gọi là **race condition**.

`useCart` có biến `cancelled` cũng vì lý do đó: đổi tài khoản lúc đang tải thì bỏ giỏ của người cũ.

## 7. Đăng nhập, giữ đăng nhập

Thứ tự khi bấm SIGN IN:

1. `validateAuth.ts` kiểm tra ô trống, email, độ dài mật khẩu.
2. `useAuth.signIn` gọi API, `saveSession` giữ token.
3. Gọi `/users/me` lấy thông tin người dùng.
4. `LoginPage` thấy `auth.user` có giá trị thì chuyển về trang đang xem dở.

**Vì sao kiểm tra ở frontend rồi backend vẫn kiểm tra lại?** Frontend kiểm tra để khách biết ngay. Backend kiểm tra để an toàn, vì ai cũng gọi thẳng API được.

**Vì sao access token chỉ để trong một biến, không để `localStorage`?** Một đoạn script lạ chạy được trên trang sẽ đọc được `localStorage`. Đổi lại, F5 là mất token, nên `useAuth` xin lại bằng refresh token nằm trong cookie mà JavaScript không đọc được.

**Vì sao `refreshSession` dùng chung một Promise?** Refresh token chỉ dùng được một lần. Năm request cùng hết hạn mà mỗi cái tự làm mới thì bốn cái sau sẽ hỏng, khách bị đăng xuất. Vì vậy chúng chờ chung một lần làm mới.

**Google:** `googleScript.ts` tải thư viện của Google một lần, Google tự vẽ nút. Khách chọn xong thì Google đưa một mã, ta chỉ chuyển mã đó cho backend kiểm tra. Để trống `VITE_GOOGLE_CLIENT_ID` thì nút tự ẩn.

### Xác nhận email

Đăng ký xong khách nhận thư có link `/verify-email?token=...`. `VerifyEmailPage` mở ra là gửi mã cho backend luôn, khách không phải bấm gì thêm.

Chưa xác nhận thì `VerifyEmailNotice` hiện ở trang hồ sơ và trang thanh toán, nút PLACE ORDER bị khóa. Khung này có hai nút:

- **SEND AGAIN**: gửi lại thư.
- **I HAVE VERIFIED**: tải lại hồ sơ. Cần nút này vì khách có thể bấm link trên điện thoại, trang đang mở ở máy tính không tự biết.

Khóa nút chỉ để giao diện rõ ràng. Backend vẫn tự chặn bằng `VerifiedEmailGuard`.

## 8. Cửa hàng: tìm, lọc, sắp xếp

- `ShopPage.tsx` giữ các lựa chọn của khách.
- `filterProducts.ts` nhận danh sách và lựa chọn, trả ra kết quả. File này **không có React**, nên dễ đọc và dễ thử.
- `filterOptions.ts` tạo danh sách lựa chọn từ chính các áo đang bán.

Luật lọc: trong một nhóm thì khớp **một** giá trị là đủ (Arsenal *hoặc* Chelsea), giữa các nhóm thì phải khớp **tất cả** (Arsenal *và* size M).

**Vì sao lọc ngay trong trình duyệt?** Shop có khoảng 100 áo, tải một lần rồi lọc thì bấm là thấy ngay. Có vài nghìn áo thì nên chuyển việc lọc sang backend, vì `GET /products` đã có sẵn các tham số lọc.

Bộ lọc `category` và kiểu sắp xếp đọc từ URL, nên menu chỉ cần mở `/shop?category=National+Teams`.

## 9. Chi tiết áo, thêm vào giỏ

`ProductPanel.tsx` giữ lựa chọn: phiên bản, size, tên in, số in, số lượng. Bấm ADD TO BAG:

1. Gom lựa chọn lại, bỏ khoảng trắng thừa.
2. Gọi `addToBag`. Chưa đăng nhập thì `runForMember` đưa sang trang đăng nhập.
3. Thành công thì nút hiện ADDED TO BAG trong 1,8 giây.

Nút bị khóa khi đang gửi, để bấm hai lần không thêm hai áo.

## 10. Giỏ hàng

- `CartItemRow.tsx`: một dòng, đổi số lượng, nút REMOVE.
- `CartSummary.tsx`: tóm tắt tiền. `SummaryItems.tsx`: danh sách ngắn các món.
- `FreeDeliveryBar.tsx`: thanh "còn mua bao nhiêu thì miễn phí ship".

**Số tiền ở đây chỉ để xem.** Số thật do backend tính lúc đặt hàng. Mức phí ship viết ở hai nơi, `utils/cartTotals.ts` và `orders.service.ts` của backend, nên **đổi một nơi thì phải đổi nơi kia**.

## 11. Thanh toán và idempotency key

`CheckoutPage.tsx` giữ mã giảm giá đang dùng và hiện tổng tiền. `CheckoutForm.tsx` giữ địa chỉ, cách trả tiền, ghi chú và nút đặt hàng.

### Mã giảm giá

`CouponList.tsx` hiện các mã khách dùng được, bấm là áp dụng. Đơn chưa đủ tiền thì mã mờ đi và ghi còn thiếu bao nhiêu. Khách vẫn gõ tay mã được ở `CouponForm.tsx`. Cả hai cùng gọi `applyCode`, nên chỉ có một chỗ xử lý.

### Chống đặt trùng

Tình huống: đơn đã tạo xong nhưng mạng đứt trước khi trình duyệt nhận được trả lời. Khách thấy lỗi và bấm lại.

```tsx
const [idempotencyKey] = useState(() => crypto.randomUUID())
```

```tsx
await createOrder(addressId, paymentMethod, note, coupon?.code, idempotencyKey)
```

- **Vì sao dùng `useState` với một hàm?** Hàm chỉ chạy một lần khi mở trang. Viết `const key = crypto.randomUUID()` thì mỗi lần vẽ lại sinh ra mã mới, bấm lại sẽ gửi mã khác và mất tác dụng.
- **Vì sao không có `setIdempotencyKey`?** Mã phải giữ nguyên suốt lần đặt hàng này. Rời trang rồi quay lại thì là lần đặt mới, có mã mới.
- **Nút đã khóa khi đang gửi, sao còn cần mã?** Khóa nút chỉ chặn bấm đúp. Nó không giúp gì khi mạng đứt, vì lúc đó nút phải mở lại cho khách bấm tiếp.

Backend xử lý mã này thế nào: xem [mục 8 của file backend](HUONG-DAN-BACKEND.md#8-idempotency-key-chống-đặt-trùng).

### Sau khi đặt xong

`handleOrdered` tải lại giỏ và sản phẩm (kho vừa đổi), rồi chuyển sang trang đơn hàng bằng `replace: true`. Nhờ vậy nút quay lại của trình duyệt không đưa về form đã gửi.

## 12. Đơn hàng, chờ chuyển khoản

`OrderPage.tsx` chọn thứ cần hiện theo trạng thái đơn:

| Trạng thái | Hiện thêm |
|---|---|
| Chuyển khoản, `PENDING`, chưa trả | Mã QR (`BankPayment.tsx`) |
| `PENDING`, chưa trả | Nút hủy đơn |
| `DELIVERED` | Form đánh giá từng món |

`BankPayment.tsx` cứ 5 giây hỏi backend một lần. Đơn thành `PAID` thì component biến mất, và hàm dọn dẹp trong `useEffect` dừng đồng hồ:

```tsx
return () => clearInterval(timer)
```

Quên dòng này thì rời trang rồi web vẫn hỏi mãi.

Trang cũng hiện hạn trả tiền (`payBefore`, do backend tính). Quá 24 giờ thì đơn tự hủy.

**Vì sao không dùng WebSocket?** Hỏi 5 giây một lần đơn giản hơn nhiều, và chờ thêm vài giây khi chuyển khoản là chấp nhận được.

## 13. Tự thiết kế áo

- `JerseyPreview.tsx` vẽ áo bằng SVG từ màu và họa tiết. Không có file ảnh nào, nên đổi màu là thấy ngay. Component này dùng lại ở giỏ hàng và đơn hàng.
- `DesignControls.tsx` là các ô chọn, `SavedDesigns.tsx` là các thiết kế đã lưu.
- Bản nháp giữ trong `sessionStorage`: khách phải đi đăng nhập giữa chừng thì quay lại không mất công làm lại.
- ADD TO BAG lưu thiết kế trước, vì giỏ hàng cần id của thiết kế.

## 14. Trang quản trị

`DashboardPage.tsx` mở mục theo URL, ví dụ `/admin?tab=orders`, nên F5 vẫn ở đúng mục.

| Mục | File | Làm được gì |
|---|---|---|
| Overview | `tabs/OverviewTab.tsx`, `overview/` | Doanh thu, biểu đồ 14 ngày, đơn chờ xác nhận |
| Products | `tabs/ProductsTab.tsx`, `products/` | Thêm, sửa áo, size, giá, kho, ảnh |
| Orders | `tabs/OrdersTab.tsx`, `orders/` | Tìm, lọc, đổi trạng thái |
| Discounts | `tabs/CouponsTab.tsx` | Tạo, bật, tắt mã giảm giá |
| Customers | `tabs/CustomersTab.tsx` | Xem tài khoản |
| Payments | `tabs/PaymentsTab.tsx` | Các khoản tiền SePay báo về |

Ô chọn trạng thái chỉ hiện bước được phép, theo `utils/orderStatus.ts`. File này phải khớp với `order-status.transitions.ts` của backend. Lỡ lệch thì backend vẫn chặn.

Admin sửa áo xong thì `onCatalogChange` tải lại sản phẩm, để cửa hàng thấy ngay.

## 15. Hiệu ứng loading và báo lỗi

| File | Khi nào hiện |
|---|---|
| `components/common/LoadingBar.tsx` | Vạch đỏ trên cùng, khi có request chạy quá 0,15 giây |
| `components/common/Loading.tsx` | Vòng xoay và chữ, khi trang chưa có dữ liệu |
| `components/common/Spinner.tsx` | Vòng xoay nhỏ trong nút |
| `components/product/ProductsLoading.tsx` | Khung xám thay cho thẻ áo |

`utils/loadingStatus.ts` **đếm** số request đang chạy thay vì nhớ có hay không. Hai request cùng chạy, một cái xong thì vạch đỏ vẫn phải còn.

Lỗi hiện ở ba chỗ: ngay dưới form (`field-error`), thông báo nhỏ (`Toast`), hoặc cả trang kèm nút thử lại (`PageMessage`).

## 16. CSS

Mỗi phần giao diện một file trong `styles/`, tất cả được nạp ở `index.css`. **Đừng đảo thứ tự import**: file sau ghi đè file trước.

Màu chung là biến trong `base.css`. Đổi `--red` là đổi màu nhấn của cả web.

## 17. Những quy tắc lặp lại khắp code

| Quy tắc | Vì sao |
|---|---|
| Khóa nút khi đang gửi | Bấm đúp không thành hai lần |
| `void ham()` khi gọi hàm `async` trong `onClick` | Cho công cụ kiểm tra biết là cố ý không chờ |
| `useEffect` có hàm dọn dẹp | Rời trang là dừng đồng hồ, bỏ kết quả cũ |
| `key={item.id}` trong danh sách | React biết dòng nào là dòng nào khi xóa, thêm |
| `if (...) return` lên đầu | Xử lý hết trường hợp đang tải, lỗi, trống rồi mới tới phần chính |
| Không gửi giá tiền lên backend | Khách sửa được mọi thứ trong trình duyệt |
| Phép tính để ở `utils/` hoặc file riêng | Trang ngắn lại, dễ đọc |

## 18. Chỗ còn thiếu

- Mở web phải tải hết sản phẩm. Có backend lưu sẵn nên hiện rất nhanh, nhưng trên 200 áo thì nên chia trang ở backend.
- Phí ship và luật chuyển trạng thái viết ở cả hai bên, phải nhớ sửa cả hai.
- Chưa có test tự động cho frontend, mới có kiểm tra kiểu (`npm run build`) và `npm run lint`.

## 19. Nên đọc code theo thứ tự nào

1. `App.tsx`: xem có những trang nào.
2. `api/client.ts`, rồi `api/coupons.ts`.
3. `hooks/useLoad.ts`.
4. `pages/cart/`: trang đơn giản, đủ props và danh sách.
5. `pages/checkout/`: form, gọi API, báo lỗi, idempotency key.
6. `pages/shop/`: nhiều state cùng lúc.
7. `pages/custom/`: khó nhất.

Cách tự học một chức năng: mở trang trên trình duyệt, bấm F12, chọn tab **Network**, bấm nút trên trang và xem request nào được gửi. Rồi tìm đường dẫn đó trong `api/`, từ đó lần ra trang và controller tương ứng.
