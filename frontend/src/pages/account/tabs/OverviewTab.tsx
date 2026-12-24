import type { OrderSummary } from '../../../types/order.ts'
import type { User } from '../../../types/user.ts'
import { OrderRow } from '../OrderRow.tsx'

export function OverviewTab({
  user,
  orders,
  wishCount,
  viewAllOrders,
}: {
  user: User
  orders: OrderSummary[]
  wishCount: number
  viewAllOrders: () => void
}) {
  return (
    <>
      <span className="kicker red">YOUR ACCOUNT</span>
      <h1>
        WELCOME BACK,
        <br />
        {user.fullName.toUpperCase()}.
      </h1>
      <div className="profile-stats">
        <div>
          {/* padStart thêm số 0 phía trước: 3 thành 03 */}
          <b>{String(orders.length).padStart(2, '0')}</b>
          <span>ORDERS</span>
        </div>
        <div>
          <b>{String(wishCount).padStart(2, '0')}</b>
          <span>WISHLIST</span>
        </div>
      </div>
      <div className="orders-head">
        <h2>RECENT ORDERS</h2>
        <button onClick={viewAllOrders}>VIEW ALL</button>
      </div>
      {orders.length === 0 && <p className="tab-note">You have no orders yet.</p>}
      {orders.slice(0, 3).map((order) => (
        <OrderRow key={order.id} order={order} />
      ))}
    </>
  )
}
