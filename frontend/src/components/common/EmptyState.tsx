// EmptyState: màn hình hiện ra khi không có gì để hiển thị,
// thay cho trang trắng, kèm một nút để người dùng đi tiếp.
// Đang dùng ở: CartPage (giỏ hàng trống), WishlistPage (chưa thích áo nào).
import { Icon } from "./Icon.tsx"

export function EmptyState({
  // Nhận 4 props do component cha truyền vào
  title,
  text,
  action,
  go,
}: {
  // Khai báo kiểu của từng prop, TypeScript kiểm tra lúc viết code và lúc build
  title: string // tiêu đề lớn
  text: string // dòng giải thích bên dưới
  action: string // chữ trên nút
  go: () => void // hàm chạy khi bấm nút (không nhận tham số, không cần trả về gì)
}) {
  return (
    <div className="empty-state">
      <span className="empty-k">K</span>
      <h1>{title}</h1>
      <p>{text}</p>
      <button
        className="btn dark"
        onClick={go}
      >
        {action} <Icon name="arrow" />
      </button>
    </div>
  )
}
