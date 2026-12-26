// Ô chọn trạng thái của một đơn, dùng ở bảng đơn và trang chi tiết
import type { OrderStatus, OrderSummary } from '../../../types/order.ts'
import { nextStatuses } from '../../../utils/orderStatus.ts'

export function OrderStatusSelect({
  order,
  onChange,
}: {
  order: OrderSummary
  onChange: (status: OrderStatus) => void
}) {
  // Chỉ hiện trạng thái hiện tại và các trạng thái được phép chuyển tới
  const next = nextStatuses[order.status]
  const options = [order.status, ...next]

  function handleChange(status: OrderStatus) {
    // Hủy hoặc trả hàng thì không quay lại được, nên hỏi lại cho chắc
    const cannotUndo = status === 'CANCELLED' || status === 'RETURNED'
    if (cannotUndo && !window.confirm(`Change order #${order.orderCode} to ${status}?`)) return
    onChange(status)
  }

  return (
    <select
      aria-label={`Status of order ${order.orderCode}`}
      value={order.status}
      disabled={next.length === 0}
      onChange={(event) => handleChange(event.target.value as OrderStatus)}
    >
      {options.map((status) => (
        <option key={status}>{status}</option>
      ))}
    </select>
  )
}
