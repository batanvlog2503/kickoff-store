import type { Order, OrderSummary, PaymentMethod } from '../types/order.ts'
import { apiGet, apiGetQuiet, apiPatch, apiPostOnce, apiPostQuiet } from './client.ts'

export type OrderList = { items: OrderSummary[]; total: number; page: number; totalPages: number }

export type BankPayment = {
  paymentCode: string
  amount: number
  bankName: string
  accountNumber: string
  qrUrl: string
  payBefore: string // quá giờ này mà chưa trả tiền thì đơn tự hủy
}

export const getMyOrders = () => apiGet<OrderList>('/orders?limit=50')
// Hai hàm Quiet: trang chuyển khoản gọi lại 5 giây một lần để chờ tiền vào
export const getMyOrder = (id: string) => apiGetQuiet<Order>(`/orders/${id}`)
export const cancelOrder = (id: string) => apiPatch<Order>(`/orders/${id}/cancel`)

// Không gửi giá tiền: backend tự tính từ giỏ hàng trong database.
// idempotencyKey: mã của lần đặt này, xem CheckoutForm.tsx
export const createOrder = (
  addressId: string,
  paymentMethod: PaymentMethod,
  customerNote: string,
  couponCode: string | undefined,
  idempotencyKey: string,
) =>
  apiPostOnce<Order>(
    '/orders',
    { addressId, paymentMethod, customerNote, couponCode },
    idempotencyKey,
  )

export const getBankPayment = (orderId: string) =>
  apiPostQuiet<BankPayment>(`/payments/orders/${orderId}`)
