// Một đơn hàng ở trang hồ sơ, bấm vào để xem chi tiết
import { Link } from 'react-router'
import type { OrderSummary } from '../../types/order.ts'
import { formatDate, formatPrice } from '../../utils/format.ts'

export function OrderRow({ order }: { order: OrderSummary }) {
  return (
    <Link className="order-link" to={`/orders/${order.id}`}>
      <div>
        <h3>#{order.orderCode}</h3>
        <p>
          Placed {formatDate(order.placedAt)} ·{' '}
          {order.paymentMethod === 'COD' ? 'Cash on delivery' : 'Bank transfer'}
        </p>
      </div>
      <div>
        <span>{order.status}</span>
        <b>{formatPrice(order.totalAmount)}</b>
      </div>
    </Link>
  )
}
