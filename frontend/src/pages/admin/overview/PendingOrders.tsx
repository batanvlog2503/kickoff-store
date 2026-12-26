// Các đơn mới đang chờ xác nhận
import { getOrders } from '../../../api/admin.ts'
import { useLoad } from '../../../hooks/useLoad.ts'
import { formatDate, formatPrice } from '../../../utils/format.ts'

export function PendingOrders({ openOrders }: { openOrders: () => void }) {
  const { data, error } = useLoad(() => getOrders('', 'PENDING', 1))

  // Chỉ hiện 5 đơn đầu, muốn xem hết thì sang mục Orders
  const orders = data ? data.items.slice(0, 5) : []

  return (
    <section className="admin-panel">
      <div className="panel-title">
        <h2>WAITING FOR YOU ({data?.total ?? 0})</h2>
        <button className="text-button" onClick={openOrders}>
          ALL ORDERS
        </button>
      </div>
      {error && <p className="admin-error">{error}</p>}
      {data?.total === 0 && <p className="tab-note">No new orders to confirm.</p>}
      {orders.map((order) => (
        <div className="list-row" key={order.id}>
          <div>
            <b>#{order.orderCode}</b>
            <small>
              {order.recipientName} · {formatDate(order.placedAt)}
            </small>
          </div>
          <strong>{formatPrice(order.totalAmount)}</strong>
        </div>
      ))}
    </section>
  )
}
