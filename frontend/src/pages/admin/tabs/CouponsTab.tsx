// Mã giảm giá: tạo mã mới, bật hoặc tắt mã đang có
import { useState } from 'react'
import { getCoupons, setCouponActive } from '../../../api/coupons.ts'
import type { Coupon } from '../../../api/coupons.ts'
import { getError } from '../../../api/errors.ts'
import { useLoad } from '../../../hooks/useLoad.ts'
import { formatDate, formatPrice } from '../../../utils/format.ts'
import { StatusBadge } from '../common/StatusBadge.tsx'
import { NewCouponForm } from './NewCouponForm.tsx'

// 10 -> "10%" hoặc 50000 -> "50.000 ₫"
function getDiscountText(coupon: Coupon) {
  if (coupon.discountType === 'PERCENT') return `${coupon.discountValue}%`
  return formatPrice(coupon.discountValue)
}

export function CouponsTab() {
  const { data: coupons, error, reload } = useLoad(getCoupons)
  const [adding, setAdding] = useState(false)
  const [message, setMessage] = useState('')

  function handleCreated() {
    setAdding(false)
    void reload()
  }

  async function toggle(coupon: Coupon) {
    try {
      await setCouponActive(coupon.id, !coupon.isActive)
      setMessage('')
    } catch (failure) {
      setMessage(getError(failure).message)
    }
    await reload()
  }

  return (
    <section className="admin-panel">
      <div className="admin-actions">
        <span className="count-note">{coupons?.length ?? 0} codes</span>
        <button className="admin-btn" onClick={() => setAdding(!adding)}>
          {adding ? 'CLOSE' : 'NEW CODE'}
        </button>
      </div>
      {adding && <NewCouponForm onCreated={handleCreated} />}
      {error && <p className="admin-error">{error}</p>}
      {message && <p className="admin-error">{message}</p>}

      <div className="table-scroll">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Discount</th>
              <th>Min order</th>
              <th>Used</th>
              <th>Expires</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {coupons?.map((coupon) => (
              <tr key={coupon.id}>
                <td>
                  <b>{coupon.code}</b>
                </td>
                <td>{getDiscountText(coupon)}</td>
                <td>{formatPrice(coupon.minSubtotal)}</td>
                <td>
                  {coupon.usedCount} / {coupon.usageLimit ?? '∞'}
                </td>
                <td>{coupon.expiresAt ? formatDate(coupon.expiresAt) : 'Never'}</td>
                <td>
                  <StatusBadge status={coupon.isActive ? 'ACTIVE' : 'OFF'} />
                </td>
                <td>
                  <button onClick={() => void toggle(coupon)}>
                    {coupon.isActive ? 'TURN OFF' : 'TURN ON'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {coupons?.length === 0 && <p className="tab-note">No discount codes yet.</p>}
    </section>
  )
}
