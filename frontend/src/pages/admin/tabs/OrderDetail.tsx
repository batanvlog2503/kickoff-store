// Chi tiết một đơn cho admin: địa chỉ giao, món hàng và mẫu in
import { getOrderDetail } from '../../../api/admin.ts'
import { OrderLine } from '../../../components/common/OrderLine.tsx'
import { useLoad } from '../../../hooks/useLoad.ts'
import { formatPrice } from '../../../utils/format.ts'

export function OrderDetail({ orderId, onBack }: { orderId: string; onBack: () => void }) {
  const { data: order, error } = useLoad(() => getOrderDetail(orderId), orderId)

  return (
    <section className="admin-panel">
      <button className="text-button" onClick={onBack}>
        ← ALL ORDERS
      </button>
      {error && <p className="field-error">{error}</p>}
      {order && (
        <>
          <h2 className="editor-title">#{order.orderCode}</h2>
          <p className="order-meta">
            {order.recipientName} · {order.recipientPhone}
            <br />
            {order.shippingAddress}
            {order.customerNote && (
              <>
                <br />
                Note: {order.customerNote}
              </>
            )}
          </p>
          {order.items.map((item) => (
            <OrderLine key={item.id} item={item} />
          ))}
          <div className="order-total">
            {order.couponCode && (
              <p>
                {order.couponCode}: −{formatPrice(order.discountAmount)}
              </p>
            )}
            <h2>TOTAL {formatPrice(order.totalAmount)}</h2>
          </div>
        </>
      )}
    </section>
  )
}
