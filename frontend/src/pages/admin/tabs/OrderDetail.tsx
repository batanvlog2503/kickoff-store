// Chi tiết một đơn cho admin: món hàng bên trái, giao hàng và thanh toán bên phải
import { useState } from 'react'
import { getOrderDetail, markOrderPaid, updateOrderStatus } from '../../../api/admin.ts'
import { getError } from '../../../api/errors.ts'
import { OrderLine } from '../../../components/common/OrderLine.tsx'
import { Loading } from '../../../components/common/Loading.tsx'
import { useLoad } from '../../../hooks/useLoad.ts'
import { formatDate, formatPrice } from '../../../utils/format.ts'
import { StatusBadge } from '../common/StatusBadge.tsx'
import { OrderStatusSelect } from '../orders/OrderStatusSelect.tsx'
import { canMarkPaid } from '../orders/canMarkPaid.ts'

export function OrderDetail({ orderId, onBack }: { orderId: string; onBack: () => void }) {
  const { data: order, error, reload } = useLoad(() => getOrderDetail(orderId), orderId)
  const [message, setMessage] = useState('')

  // Gửi thay đổi rồi tải lại đơn
  async function run(action: Promise<unknown>) {
    try {
      await action
      setMessage('')
    } catch (failure) {
      setMessage(getError(failure).message)
    }
    await reload()
  }

  if (error) return <p className="admin-error">{error}</p>
  if (!order) return <Loading small text="Loading..." />

  return (
    <>
      <button className="text-button" onClick={onBack}>
        ← ALL ORDERS
      </button>
      {message && <p className="admin-error">{message}</p>}

      <div className="order-detail">
        <section className="admin-panel">
          <div className="panel-title">
            <h2>#{order.orderCode}</h2>
            <span>{formatDate(order.placedAt)}</span>
          </div>
          {order.items.map((item) => (
            <OrderLine key={item.id} item={item} />
          ))}
          <dl className="order-sums">
            <dt>Subtotal</dt>
            <dd>{formatPrice(order.subtotal)}</dd>
            {order.couponCode && (
              <>
                <dt>Discount ({order.couponCode})</dt>
                <dd>−{formatPrice(order.discountAmount)}</dd>
              </>
            )}
            <dt>Shipping</dt>
            <dd>{formatPrice(order.shippingFee)}</dd>
            <dt className="total">Total</dt>
            <dd className="total">{formatPrice(order.totalAmount)}</dd>
          </dl>
        </section>

        <div>
          <section className="admin-panel">
            <h2>STATUS</h2>
            <OrderStatusSelect
              order={order}
              onChange={(status) => void run(updateOrderStatus(order.id, status))}
            />
          </section>

          <section className="admin-panel">
            <h2>PAYMENT</h2>
            <p>{order.paymentMethod === 'COD' ? 'Cash on delivery' : 'Bank transfer'}</p>
            <StatusBadge status={order.paymentStatus} />
            {canMarkPaid(order) && (
              <button className="admin-btn" onClick={() => void run(markOrderPaid(order.id))}>
                MARK PAID
              </button>
            )}
          </section>

          <section className="admin-panel">
            <h2>DELIVER TO</h2>
            <p>
              <b>{order.recipientName}</b>
              <br />
              {order.recipientPhone}
              <br />
              {order.shippingAddress}
            </p>
            {order.customerNote && <p>Note: {order.customerNote}</p>}
          </section>
        </div>
      </div>
    </>
  )
}
