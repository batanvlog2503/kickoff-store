import type { OrderStatus } from '../types/order.ts'

// Từ trạng thái này được chuyển sang trạng thái nào.
// Phải khớp với order-status.transitions.ts của backend, vì backend mới là nơi quyết định
export const nextStatuses: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['PROCESSING', 'CANCELLED'],
  PROCESSING: ['SHIPPED', 'CANCELLED'],
  SHIPPED: ['DELIVERED', 'RETURNED'],
  DELIVERED: ['RETURNED'],
  CANCELLED: [],
  RETURNED: [],
}
