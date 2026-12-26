import { apiGet, apiPatch, apiPost } from './client.ts'

// Mã khách đã áp dụng và số tiền được giảm
export type AppliedCoupon = { code: string; discountAmount: number }

// Các mã khách này đang dùng được
export const getAvailableCoupons = () => apiGet<AvailableCoupon[]>('/coupons/available')

export const checkCoupon = (code: string, subtotal: number) =>
  apiPost<AppliedCoupon>('/coupons/check', { code, subtotal })

// ===== Dành cho admin =====
export type DiscountType = 'PERCENT' | 'FIXED'
export type Coupon = {
  id: string
  code: string
  discountType: DiscountType
  discountValue: number
  minSubtotal: number
  usageLimit: number | null // null là không giới hạn
  usedCount: number
  expiresAt: string | null // null là không hết hạn
  isActive: boolean
}
// Khách chỉ thấy bấy nhiêu, không thấy số lượt đã dùng
export type AvailableCoupon = Pick<
  Coupon,
  'code' | 'discountType' | 'discountValue' | 'minSubtotal' | 'expiresAt'
>
// Trường để undefined thì không được gửi đi
export type NewCoupon = {
  code: string
  discountType: DiscountType
  discountValue: number
  minSubtotal?: number
  usageLimit?: number
  expiresAt?: string
}

export const getCoupons = () => apiGet<Coupon[]>('/coupons')
export const createCoupon = (coupon: NewCoupon) => apiPost<Coupon>('/coupons', coupon)
export const setCouponActive = (id: string, isActive: boolean) =>
  apiPatch<Coupon>(`/coupons/${id}`, { isActive })
