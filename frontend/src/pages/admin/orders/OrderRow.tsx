// Một dòng trong bảng đơn hàng
import type { OrderStatus, OrderSummary } from '../../../types/order.ts'
import { formatDate, formatPrice } from '../../../utils/format.ts'
import { StatusBadge } from '../common/StatusBadge.tsx'
import { OrderStatusSelect } from './OrderStatusSelect.tsx'

export function OrderRow({
  order,
  onOpen,
  onStatusChange,
}: {
  order: OrderSummary
  onOpen: () => void
  onStatusChange: (status: OrderStatus) => void
}) {
  return (
    <tr>
      <td>
        <b>#{order.orderCode}</b>
        <small>{formatDate(order.placedAt)}</small>
      </td>
      <td>
        {order.recipientName}
        <small>{order.recipientPhone}</small>
      </td>
      <td>{formatPrice(order.totalAmount)}</td>
      <td>
        <StatusBadge status={order.paymentStatus} />
        <small>{order.paymentMethod === 'COD' ? 'Cash on delivery' : 'Bank transfer'}</small>
      </td>
      <td>
        <OrderStatusSelect order={order} onChange={onStatusChange} />
      </td>
      <td>
        <button onClick={onOpen}>VIEW</button>
      </td>
    </tr>
  )
}
