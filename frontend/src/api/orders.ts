import type { Order, OrderSummary, PaymentMethod } from '../types/order.ts'
import { apiGet, apiPatch, apiPost } from './client.ts'

export type OrderList = { items: OrderSummary[]; total: number; page: number; totalPages: number }

export type BankPayment = {
  paymentCode: string
  amount: number
  bankName: string
  accountNumber: string
  qrUrl: string
}

export const getMyOrders = () => apiGet<OrderList>('/orders?limit=50')
export const getMyOrder = (id: string) => apiGet<Order>(`/orders/${id}`)
export const cancelOrder = (id: string) => apiPatch<Order>(`/orders/${id}/cancel`)

// Không gửi giá tiền: backend tự tính từ giỏ hàng trong database
export const createOrder = (
  addressId: string,
  paymentMethod: PaymentMethod,
  customerNote: string,
  couponCode?: string,
) => apiPost<Order>('/orders', { addressId, paymentMethod, customerNote, couponCode })

export const getBankPayment = (orderId: string) =>
  apiPost<BankPayment>(`/payments/orders/${orderId}`)
