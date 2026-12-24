import type { OrderSummary } from '../../../types/order.ts'
import { OrderRow } from '../OrderRow.tsx'

export function OrdersTab({ orders }: { orders: OrderSummary[] }) {
  return (
    <>
      <h1>ORDERS</h1>
      {orders.length === 0 && <p className="tab-note">You have no orders yet.</p>}
      {orders.map((order) => (
        <OrderRow key={order.id} order={order} />
      ))}
    </>
  )
}
