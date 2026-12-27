import { escapeHtml } from '../../common/utils/html.util.js';

export type OrderMailKind = 'PLACED' | 'PAID' | 'CANCELLED';

// Mọi thứ cần để viết thư. Dữ liệu này nằm trong hàng đợi, gửi thư không cần hỏi database nữa
export interface IOrderMail {
  kind: OrderMailKind;
  email: string;
  orderId: string;
  orderCode: string;
  recipientName: string;
  shippingAddress: string;
  items: { name: string; size: string; quantity: number; lineTotal: number }[];
  discountAmount: number;
  shippingFee: number;
  totalAmount: number;
  // Câu riêng của từng thư: cách trả tiền, lý do hủy...
  message: string;
}

const TITLES: Record<OrderMailKind, string> = {
  PLACED: 'KickOff Store đã nhận đơn hàng',
  PAID: 'KickOff Store đã nhận được tiền của đơn',
  CANCELLED: 'Đơn hàng đã bị hủy:',
};

const formatMoney = (value: number) => `${value.toLocaleString('vi-VN')} đ`;

// Ghép tiêu đề và nội dung thư về đơn hàng. Chỉ tạo chữ, không gửi
export function buildOrderMail(order: IOrderMail, frontendUrl: string) {
  const items = order.items
    .map(
      (item) =>
        `<li>${escapeHtml(item.name)} (${escapeHtml(item.size)}) x ${item.quantity}: ${formatMoney(item.lineTotal)}</li>`,
    )
    .join('');
  const discount =
    order.discountAmount > 0
      ? `Giảm giá: -${formatMoney(order.discountAmount)}<br>`
      : '';
  const link = `${frontendUrl}/orders/${order.orderId}`;

  return {
    subject: `${TITLES[order.kind]} ${order.orderCode}`,
    html: `<p>Chào ${escapeHtml(order.recipientName)},</p>
           <p>${escapeHtml(order.message)}</p>
           <p><b>Đơn ${order.orderCode}</b></p>
           <ul>${items}</ul>
           <p>${discount}Phí giao hàng: ${formatMoney(order.shippingFee)}<br>
           <b>Tổng cộng: ${formatMoney(order.totalAmount)}</b></p>
           <p>Giao tới: ${escapeHtml(order.shippingAddress)}</p>
           <p><a href="${link}">Xem đơn hàng</a></p>`,
  };
}
