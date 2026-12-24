// Phí ship để HIỂN THỊ trước khi đặt. Số tiền thật do backend tính,
// hai số này phải khớp với orders.service.ts
export const FREE_DELIVERY_FROM = 1_000_000
export const DELIVERY_FEE = 30_000

export function getDeliveryFee(subtotal: number) {
  if (subtotal >= FREE_DELIVERY_FROM) return 0
  return DELIVERY_FEE
}
