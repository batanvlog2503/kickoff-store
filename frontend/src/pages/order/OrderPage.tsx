// Chi tiết một đơn hàng: trạng thái, món hàng, chuyển khoản, hủy đơn, đánh giá
import { useState } from 'react'
import { useLocation, useParams } from 'react-router'
import { getError } from '../../api/errors.ts'
import { cancelOrder, getMyOrder } from '../../api/orders.ts'
import { OrderLine } from '../../components/common/OrderLine.tsx'
import { Loading } from '../../components/common/Loading.tsx'
import { PageMessage } from '../../components/common/PageMessage.tsx'
import { useLoad } from '../../hooks/useLoad.ts'
import { formatDate, formatPrice } from '../../utils/format.ts'
import { BankPayment } from './BankPayment.tsx'
import { ReviewForm } from './ReviewForm.tsx'

export function OrderPage() {
  const { id = '' } = useParams()
  const location = useLocation()
  const justOrdered = (location.state as { justOrdered?: boolean } | null)?.justOrdered === true
  const { data: order, error, reload } = useLoad(() => getMyOrder(id), id)
  const [message, setMessage] = useState('')

  if (!order && error) return <PageMessage text={error} />
  if (!order) return <Loading text="LOADING YOUR ORDER..." />

  const isPaid = order.paymentStatus === 'PAID'
  const needsTransfer =
    order.paymentMethod === 'BANK_TRANSFER' && order.status === 'PENDING' && !isPaid
  const canCancel = order.status === 'PENDING' && !isPaid

  async function handleCancel() {
    if (!window.confirm('Cancel this order?')) return
    try {
      await cancelOrder(id)
      await reload()
    } catch (failure) {
      setMessage(getError(failure).message)
    }
  }

  return (
    <main className="simple-page order-page">
      <div className="cart-title">
        <span>{justOrdered ? 'THANK YOU. YOUR ORDER IS PLACED.' : 'YOUR ORDER'}</span>
        <h1>#{order.orderCode}</h1>
      </div>
      <p className="order-meta">
        <b>{order.status}</b> · {order.paymentMethod === 'COD' ? 'Cash on delivery' : 'Bank transfer'}{' '}
        ({order.paymentStatus}) · {formatDate(order.placedAt)}
      </p>

      {needsTransfer && <BankPayment orderId={order.id} checkPaid={reload} />}

      {order.items.map((item) => (
        <OrderLine key={item.id} item={item}>
          {order.status === 'DELIVERED' && <ReviewForm orderItemId={item.id} />}
        </OrderLine>
      ))}

      <div className="order-total">
        <p>Subtotal: {formatPrice(order.subtotal)}</p>
        {order.couponCode && (
          <p>
            Discount ({order.couponCode}): −{formatPrice(order.discountAmount)}
          </p>
        )}
        <p>Delivery: {order.shippingFee === 0 ? 'Free' : formatPrice(order.shippingFee)}</p>
        <h2>TOTAL {formatPrice(order.totalAmount)}</h2>
      </div>
      <p className="tab-note">
        Deliver to: {order.recipientName} · {order.recipientPhone} · {order.shippingAddress}
      </p>
      {message && <small className="field-error">{message}</small>}
      {canCancel && (
        <button className="btn dark" onClick={() => void handleCancel()}>
          CANCEL ORDER
        </button>
      )}
    </main>
  )
}
