// Bảng đơn hàng: tìm, lọc theo trạng thái, đổi trạng thái
import { useState } from 'react'
import { getOrders, updateOrderStatus } from '../../../api/admin.ts'
import { getError } from '../../../api/errors.ts'
import { Pager } from '../../../components/common/Pager.tsx'
import { useLoad } from '../../../hooks/useLoad.ts'
import type { OrderStatus } from '../../../types/order.ts'
import { nextStatuses } from '../../../utils/orderStatus.ts'
import { FilterButtons } from '../common/FilterButtons.tsx'
import { OrderRow } from '../orders/OrderRow.tsx'
import { OrderDetail } from './OrderDetail.tsx'

// Tên của mọi trạng thái: PENDING, CONFIRMED, ...
const statuses = Object.keys(nextStatuses)

export function OrdersTab() {
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState('') // '' là tất cả
  const [page, setPage] = useState(1)
  const [message, setMessage] = useState('')
  const [openId, setOpenId] = useState('') // đơn đang xem chi tiết, '' là đang xem bảng

  // Từ khóa, trạng thái hoặc trang thay đổi thì tải lại
  const { data, error, reload } = useLoad(
    () => getOrders(keyword, status, page),
    `${keyword}|${status}|${page}`,
  )

  // Đổi từ khóa hoặc bộ lọc thì quay về trang 1
  function changeKeyword(value: string) {
    setKeyword(value)
    setPage(1)
  }

  function changeFilter(value: string) {
    setStatus(value)
    setPage(1)
  }

  async function changeStatus(orderId: string, newStatus: OrderStatus) {
    try {
      await updateOrderStatus(orderId, newStatus)
      setMessage('')
    } catch (failure) {
      setMessage(getError(failure).message)
    }
    await reload()
  }

  function closeDetail() {
    setOpenId('')
    void reload() // trong trang chi tiết có thể đã đổi trạng thái
  }

  if (openId) return <OrderDetail orderId={openId} onBack={closeDetail} />

  return (
    <section className="admin-panel">
      <div className="admin-actions">
        <input
          className="admin-search"
          placeholder="Search order code, name or phone"
          aria-label="Search orders"
          value={keyword}
          onChange={(event) => changeKeyword(event.target.value)}
        />
      </div>
      <FilterButtons options={statuses} value={status} onChange={changeFilter} />
      {error && <p className="admin-error">{error}</p>}
      {message && <p className="admin-error">{message}</p>}

      <div className="table-scroll">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Order</th>
              <th>Customer</th>
              <th>Total</th>
              <th>Payment</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {data?.items.map((order) => (
              <OrderRow
                key={order.id}
                order={order}
                onOpen={() => setOpenId(order.id)}
                onStatusChange={(newStatus) => void changeStatus(order.id, newStatus)}
              />
            ))}
          </tbody>
        </table>
      </div>
      {data?.items.length === 0 && <p className="tab-note">No orders found.</p>}
      <Pager page={page} totalPages={data?.totalPages ?? 1} onChange={setPage} />
    </section>
  )
}
