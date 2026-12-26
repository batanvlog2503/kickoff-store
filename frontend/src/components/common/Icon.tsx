// Icon: vẽ các biểu tượng nhỏ bằng SVG (kính lúp, trái tim, giỏ hàng...).
// Cách dùng: <Icon name="heart" />  hoặc  <Icon name="heart" size={19} />
// Dùng ở: header, thẻ sản phẩm, các nút bấm...
// Muốn thêm biểu tượng mới: thêm một dòng vào "paths" bên dưới.
import type { ReactNode } from 'react'

export function Icon({
  // Nhận 2 props. size không truyền thì mặc định là 21
  name,
  size = 21,
}: {
  name: string // tên biểu tượng, phải trùng một khóa trong "paths"
  size?: number // chiều rộng và cao (px), dấu ? nghĩa là không bắt buộc
}) {
  // Bảng tra: tên biểu tượng -> các nét vẽ SVG.
  // Record<string, ReactNode> = object có khóa là chuỗi, giá trị là JSX
  // key là string còn value là jsx(ReactNode)
  // Record<K, V> là kiểu của TypeScript cho một object dùng như bảng tra: mọi khóa kiểu K, mọi giá trị kiểu V.
  const paths: Record<string, ReactNode> = {
    // kính lúp
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-4-4" />
      </>
    ),
    // người dùng
    user: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </>
    ),
    // trái tim (yêu thích)
    heart: (
      <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />
    ),
    // túi mua hàng
    bag: (
      <>
        <path d="M6 8h12l1 13H5L6 8Z" />
        <path d="M9 9V6a3 3 0 0 1 6 0v3" />
      </>
    ),
    // nút menu trên điện thoại
    menu: (
      <>
        <path d="M3 7h18M3 17h18" />
      </>
    ),
    // dấu X
    close: <path d="m5 5 14 14M19 5 5 19" />,
    // mũi tên sang phải
    arrow: <path d="M5 12h14m-5-5 5 5-5 5" />,
    // mũi tên quay lại
    left: <path d="m15 18-6-6 6-6" />,
    // dấu trừ
    minus: <path d="M5 12h14" />,
    // dấu cộng
    plus: <path d="M12 5v14M5 12h14" />,
    // thùng rác
    trash: (
      <>
        <path d="M4 7h16M9 7V4h6v3m3 0-1 14H7L6 7" />
        <path d="M10 11v6m4-6v6" />
      </>
    ),
    // bộ lọc
    filter: <path d="M4 6h16M7 12h10m-7 6h4" />,
    // dấu tích
    check: <path d="m5 12 4 4L19 6" />,
    // nhãn giá (mã giảm giá)
    tag: <path d="M3 12V4h8l10 10-8 8L3 12Zm5-3.5v.01" />,
    // thẻ ngân hàng
    card: <path d="M3 6h18v13H3V6Zm0 5h18M7 15h4" />,
    // hộp sản phẩm
    box: (
      <>
        <path d="m4 7 8-4 8 4-8 4-8-4Z" />
        <path d="M4 7v10l8 4 8-4V7m-8 4v10" />
      </>
    ),
    // ghim bản đồ (địa chỉ)
    pin: (
      <>
        <path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21Z" />
        <circle cx="12" cy="9.5" r="2.5" />
      </>
    ),
    // thanh chỉnh (cài đặt)
    settings: (
      <>
        <path d="M4 8h9m6 0h1M4 16h1m6 0h9" />
        <circle cx="16" cy="8" r="3" />
        <circle cx="8" cy="16" r="3" />
      </>
    ),
    // cánh cửa và mũi tên đi ra (đăng xuất)
    logout: <path d="M10 4H5v16h5m5-4 4-4-4-4m4 4H9" />,
    // biểu đồ
    chart: (
      <>
        <path d="M4 20V10m6 10V4m6 16v-7m5 7H2" />
      </>
    ),
  };
  // Khung SVG chung, chỉ phần nét vẽ bên trong thay đổi theo name
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24" // hệ tọa độ vẽ 24x24, phóng to thu nhỏ theo size
      fill="none"
      stroke="currentColor" // màu nét = màu chữ của thẻ cha
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true" // chỉ để trang trí, trình đọc màn hình bỏ qua
    >
      {/* lấy nét vẽ theo tên; gõ sai tên thì khung trống */}
      {paths[name]}
    </svg>
  );
}
