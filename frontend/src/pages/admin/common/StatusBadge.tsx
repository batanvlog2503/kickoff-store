// Nhãn trạng thái có màu: xanh là xong, vàng là cần làm, đỏ là có vấn đề
const colors: Record<string, string> = {
  // Đơn hàng
  PENDING: 'yellow',
  CONFIRMED: 'blue',
  PROCESSING: 'blue',
  SHIPPED: 'blue',
  DELIVERED: 'green',
  CANCELLED: 'red',
  RETURNED: 'red',
  // Thanh toán
  UNPAID: 'yellow',
  PAID: 'green',
  MATCHED: 'green',
  REVIEW_REQUIRED: 'red',
  // Mã giảm giá, tài khoản
  ACTIVE: 'green',
  ADMIN: 'blue',
}

export function StatusBadge({ status }: { status: string }) {
  // Trạng thái không có trong bảng thì dùng màu xám
  const color = colors[status] ?? 'gray'
  // "REVIEW_REQUIRED" -> "REVIEW REQUIRED"
  const text = status.replaceAll('_', ' ')

  return <span className={`badge ${color}`}>{text}</span>
}
