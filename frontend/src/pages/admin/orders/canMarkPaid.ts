import type { OrderSummary } from '../../../types/order.ts'

// Đơn còn hiệu lực và chưa trả tiền thì admin mới được bấm MARK PAID
export function canMarkPaid(order: OrderSummary) {
  const isClosed = order.status === 'CANCELLED' || order.status === 'RETURNED'
  const isWaiting = order.paymentStatus === 'UNPAID' || order.paymentStatus === 'PENDING'
  return !isClosed && isWaiting
}
