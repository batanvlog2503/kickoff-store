import { buildOrderMail, type IOrderMail } from './order-mail.template.js';

const order: IOrderMail = {
  kind: 'PLACED',
  email: 'lan@example.com',
  orderId: '7',
  orderCode: 'KO261228ABCDEF',
  recipientName: 'Lan',
  shippingAddress: '1 Lê Lợi',
  items: [{ name: 'Áo Arsenal', size: 'M', quantity: 2, lineTotal: 1_000_000 }],
  discountAmount: 0,
  shippingFee: 30_000,
  totalAmount: 1_030_000,
  message: 'Bạn trả tiền khi nhận hàng.',
};

describe('buildOrderMail', () => {
  it('có mã đơn, sản phẩm, tổng tiền và link tới đơn', () => {
    const { subject, html } = buildOrderMail(order, 'http://shop.test');
    expect(subject).toContain('KO261228ABCDEF');
    expect(html).toContain('Áo Arsenal (M) x 2');
    expect(html).toContain('1.030.000 đ');
    expect(html).toContain('http://shop.test/orders/7');
    expect(html).not.toContain('Giảm giá');
  });

  it('chữ khách nhập không thành mã HTML', () => {
    const recipientName = '<a href="http://xau.test">Trúng thưởng</a>';
    const { html } = buildOrderMail(
      { ...order, recipientName },
      'http://shop.test',
    );
    expect(html).not.toContain('<a href="http://xau.test">');
    expect(html).toContain('&lt;a href=');
  });
});
