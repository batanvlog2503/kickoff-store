import { useState } from 'react'
import { getOrders, markOrderPaid, updateOrderStatus } from '../../../api/admin.ts'
import { getError } from '../../../api/errors.ts'
import { Pager } from '../../../components/common/Pager.tsx'
import { useLoad } from '../../../hooks/useLoad.ts'
import type { OrderStatus } from '../../../types/order.ts'
import { formatDate, formatPrice } from '../../../utils/format.ts'
import { nextStatuses } from '../../../utils/orderStatus.ts'
import { OrderDetail } from './OrderDetail.tsx'

export function OrdersTab() {
  const [keyword, setKeyword] = useState('')
  const [page, setPage] = useState(1)
  const [message, setMessage] = useState('')
  const [openId, setOpenId] = useState('') // đơn đang xem chi tiết, '' là đang xem bảng
  const { data, error, reload } = useLoad(() => getOrders(keyword, page), `${keyword}|${page}`)

  // Gửi thay đổi rồi tải lại bảng
  async function run(action: Promise<unknown>) {
    try {
      await action
      setMessage('')
    } catch (failure) {
      setMessage(getError(failure).message)
    }
    await reload()
  }

  if (openId) return <OrderDetail orderId={openId} onBack={() => setOpenId('')} />

  return (
    <section className="admin-panel">
      <input
        className="admin-search"
        placeholder="Search order code, name or phone"
        aria-label="Search orders"
        value={keyword}
        onChange={(event) => {
          setKeyword(event.target.value)
          setPage(1)
        }}
      />
      {(error || message) && <p className="field-error">{error || message}</p>}
      <table className="admin-table">
        <thead>
          <tr>
            <th>ORDER</th>
            <th>CUSTOMER</th>
            <th>DATE</th>
            <th>TOTAL</th>
            <th>PAYMENT</th>
            <th>STATUS</th>
          </tr>
        </thead>
        <tbody>
          {data?.items.map((order) => {
            const isClosed = order.status === 'CANCELLED' || order.status === 'RETURNED'
            const canMarkPaid =
              !isClosed && (order.paymentStatus === 'UNPAID' || order.paymentStatus === 'PENDING')

            return (
              <tr key={order.id}>
                <td>
                  #{order.orderCode} <button onClick={() => setOpenId(order.id)}>VIEW</button>
                </td>
                <td>
                  {order.recipientName}
                  <br />
                  {order.recipientPhone}
                </td>
                <td>{formatDate(order.placedAt)}</td>
                <td>{formatPrice(order.totalAmount)}</td>
                <td>
                  {order.paymentMethod} · {order.paymentStatus}{' '}
                  {canMarkPaid && (
                    <button onClick={() => void run(markOrderPaid(order.id))}>MARK PAID</button>
                  )}
                </td>
                <td>
                  <select
                    aria-label={`Status of order ${order.orderCode}`}
                    value={order.status}
                    disabled={nextStatuses[order.status].length === 0}
                    onChange={(event) =>
                      void run(updateOrderStatus(order.id, event.target.value as OrderStatus))
                    }
                  >
                    {/* Chỉ hiện trạng thái hiện tại và các trạng thái được phép chuyển tới */}
                    {[order.status, ...nextStatuses[order.status]].map((status) => (
                      <option key={status}>{status}</option>
                    ))}
                  </select>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      {data?.items.length === 0 && <p className="tab-note">No orders.</p>}
      <Pager page={page} totalPages={data?.totalPages ?? 1} onChange={setPage} />
    </section>
  )
}
