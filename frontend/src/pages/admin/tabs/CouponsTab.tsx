import { useState } from 'react'
import { getCoupons, setCouponActive } from '../../../api/coupons.ts'
import type { Coupon } from '../../../api/coupons.ts'
import { getError } from '../../../api/errors.ts'
import { useLoad } from '../../../hooks/useLoad.ts'
import { formatDate, formatPrice } from '../../../utils/format.ts'
import { NewCouponForm } from './NewCouponForm.tsx'

export function CouponsTab() {
  const { data: coupons, error, reload } = useLoad(getCoupons)
  const [message, setMessage] = useState('')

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
      <NewCouponForm onCreated={() => void reload()} />
      {(error || message) && <p className="field-error">{error || message}</p>}
      <table className="admin-table">
        <thead>
          <tr>
            <th>CODE</th>
            <th>DISCOUNT</th>
            <th>MIN ORDER</th>
            <th>USED</th>
            <th>EXPIRES</th>
            <th>STATUS</th>
          </tr>
        </thead>
        <tbody>
          {coupons?.map((coupon) => (
            <tr key={coupon.id}>
              <td>
                <b>{coupon.code}</b>
              </td>
              <td>
                {coupon.discountType === 'PERCENT'
                  ? `${coupon.discountValue}%`
                  : formatPrice(coupon.discountValue)}
              </td>
              <td>{formatPrice(coupon.minSubtotal)}</td>
              <td>
                {coupon.usedCount} / {coupon.usageLimit ?? '∞'}
              </td>
              <td>{coupon.expiresAt ? formatDate(coupon.expiresAt) : 'Never'}</td>
              <td>
                {coupon.isActive ? 'ACTIVE' : 'OFF'}{' '}
                <button onClick={() => void toggle(coupon)}>
                  {coupon.isActive ? 'TURN OFF' : 'TURN ON'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {coupons?.length === 0 && <p className="tab-note">No discount codes yet.</p>}
    </section>
  )
}
