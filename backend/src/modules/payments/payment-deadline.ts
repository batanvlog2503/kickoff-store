// Đơn chuyển khoản phải trả tiền trong 24 giờ, quá hạn thì tự hủy
const PAYMENT_HOURS = 24;

export function getPaymentDeadline(placedAt: Date): Date {
  return new Date(placedAt.getTime() + PAYMENT_HOURS * 60 * 60 * 1000);
}

// Đơn đặt trước thời điểm này là đã quá hạn trả tiền
export function getExpiredBefore(now = new Date()): Date {
  return new Date(now.getTime() - PAYMENT_HOURS * 60 * 60 * 1000);
}
