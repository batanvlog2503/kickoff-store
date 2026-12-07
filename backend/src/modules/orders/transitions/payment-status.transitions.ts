import { PaymentStatus } from '../enums/payment-status.enum.js';

// Bảng chuyển trạng thái thanh toán: key là trạng thái hiện tại,
// value là các trạng thái được phép chuyển sang.
// REFUNDED là trạng thái cuối nên không đi tiếp được.
export const ALLOWED_PAYMENT_TRANSITIONS: Record<
  PaymentStatus,
  PaymentStatus[]
> = {
  [PaymentStatus.UNPAID]: [PaymentStatus.PAID],
  [PaymentStatus.PENDING]: [PaymentStatus.PAID, PaymentStatus.UNPAID],
  [PaymentStatus.PAID]: [PaymentStatus.REFUNDED],
  [PaymentStatus.REFUNDED]: [],
};
