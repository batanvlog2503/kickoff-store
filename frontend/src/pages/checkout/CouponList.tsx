// Các mã khách đang dùng được. Bấm vào mã là áp dụng luôn, không phải gõ
import { getAvailableCoupons } from '../../api/coupons.ts'
import { Loading } from '../../components/common/Loading.tsx'
import { useLoad } from '../../hooks/useLoad.ts'
import { getDiscountText } from '../../utils/couponText.ts'
import { formatDate, formatPrice } from '../../utils/format.ts'

export function CouponList({
  subtotal,
  onPick,
}: {
  subtotal: number
  onPick: (code: string) => void
}) {
  const { data: coupons, error } = useLoad(getAvailableCoupons)

  if (error) return null // không tải được thì khách vẫn tự gõ mã ở ô bên trên
  if (!coupons) return <Loading small text="Loading discount codes..." />
  if (coupons.length === 0) return null

  return (
    <ul className="coupon-list">
      {coupons.map((coupon) => {
        const missing = coupon.minSubtotal - subtotal // còn thiếu bao nhiêu thì đủ điều kiện
        return (
          <li key={coupon.code}>
            <button type="button" disabled={missing > 0} onClick={() => onPick(coupon.code)}>
              <b>{coupon.code}</b>
              <span>
                {getDiscountText(coupon)} off
                {coupon.minSubtotal > 0 && ` orders from ${formatPrice(coupon.minSubtotal)}`}
                {coupon.expiresAt && ` · until ${formatDate(coupon.expiresAt)}`}
              </span>
              <i>{missing > 0 ? `Add ${formatPrice(missing)} more` : 'USE'}</i>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
