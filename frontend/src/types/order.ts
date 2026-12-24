import type { DesignLook } from './design.ts'

export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'PROCESSING'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'RETURNED'

export type PaymentMethod = 'COD' | 'BANK_TRANSFER'
export type PaymentStatus = 'UNPAID' | 'PENDING' | 'PAID' | 'REFUNDED'

export type OrderItem = {
  id: string
  productName: string
  size: string | null
  versionType: string | null
  customName: string | null
  customNumber: string | null
  design: DesignLook | null // khác null là áo thiết kế riêng
  unitPrice: number
  quantity: number
  lineTotal: number
}

// Dùng cho danh sách, không kèm món hàng
export type OrderSummary = {
  id: string
  orderCode: string
  status: OrderStatus
  paymentMethod: PaymentMethod
  paymentStatus: PaymentStatus
  recipientName: string
  recipientPhone: string
  subtotal: number
  discountAmount: number
  couponCode: string | null
  shippingFee: number
  totalAmount: number
  placedAt: string
}

export type Order = OrderSummary & {
  shippingAddress: string
  customerNote: string | null
  items: OrderItem[]
}
