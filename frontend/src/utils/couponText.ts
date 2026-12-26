// Chữ mô tả mã giảm giá, dùng ở trang thanh toán và trang admin
import type { DiscountType } from '../api/coupons.ts'
import { formatPrice } from './format.ts'

// 10 -> "10%" hoặc 50000 -> "50.000 ₫"
export function getDiscountText(coupon: { discountType: DiscountType; discountValue: number }) {
  if (coupon.discountType === 'PERCENT') return `${coupon.discountValue}%`
  return formatPrice(coupon.discountValue)
}
