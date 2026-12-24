import {
  BASE_URL,
  SEPAY_KEY,
  call,
  createAddress,
  createAdmin,
  createCustomer,
  createProduct,
  getStock,
  placeOrder,
} from './helpers.js';

describe('Đặt hàng và thanh toán', () => {
  let admin: string;
  let customer: string;
  let addressId: string;

  beforeAll(async () => {
    admin = await createAdmin('admin-orders@example.com');
    customer = await createCustomer('khach-orders@example.com');
    addressId = await createAddress(customer);
  });

  it('đặt hàng: tính tiền, trừ kho, xóa giỏ', async () => {
    const { variantId } = await createProduct(admin, 'ao-mot', 3);
    const order = await placeOrder(customer, addressId, variantId);

    expect(order.status).toBe(201);
    expect(order.data.subtotal).toBe(500_000);
    expect(order.data.shippingFee).toBe(30_000);
    expect(order.data.totalAmount).toBe(530_000);
    expect(await getStock(variantId)).toBe(2);

    const cart = await call('GET', '/carts/me', { token: customer });
    expect(cart.data.items).toEqual([]);
  });

  it('hủy đơn thì hoàn kho, hủy lần hai thì báo lỗi', async () => {
    const { variantId } = await createProduct(admin, 'ao-huy', 1);
    const order = await placeOrder(customer, addressId, variantId);
    expect(await getStock(variantId)).toBe(0);

    const path = `/orders/${order.data.id}/cancel`;
    expect((await call('PATCH', path, { token: customer })).status).toBe(200);
    expect(await getStock(variantId)).toBe(1);

    const again = await call('PATCH', path, { token: customer });
    expect(again.status).toBeGreaterThanOrEqual(400);
    expect(await getStock(variantId)).toBe(1);
  });

  it('còn 1 áo, hai khách mua cùng lúc: chỉ một người mua được', async () => {
    const { variantId } = await createProduct(admin, 'ao-cuoi-cung', 1);
    const other = await createCustomer('khach-2@example.com');
    const otherAddress = await createAddress(other);

    // Cả hai đều đã bỏ được áo vào giỏ
    for (const token of [customer, other]) {
      await call('POST', '/carts/me/items', {
        token,
        body: { productVariantId: variantId, quantity: 1 },
      });
    }

    const results = await Promise.all([
      call('POST', '/orders', { token: customer, body: { addressId } }),
      call('POST', '/orders', {
        token: other,
        body: { addressId: otherAddress },
      }),
    ]);

    const statuses = results.map((result) => result.status).sort();
    expect(statuses).toEqual([201, 409]);
    expect(await getStock(variantId)).toBe(0);
  });

  describe('webhook SePay', () => {
    async function sendWebhook(body: object, key = SEPAY_KEY) {
      const response = await fetch(`${BASE_URL}/payments/webhooks/sepay`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Apikey ${key}`,
        },
        body: JSON.stringify(body),
      });
      return response.status;
    }

    it('chỉ xác nhận khi đúng khóa, đúng mã đơn, đúng số tiền', async () => {
      // Bước 1: đặt đơn chuyển khoản
      const { variantId } = await createProduct(admin, 'ao-chuyen-khoan', 2);
      const { data: order } = await placeOrder(
        customer,
        addressId,
        variantId,
        'BANK_TRANSFER',
      );
      await call('POST', `/payments/orders/${order.id}`, { token: customer });

      const getPaymentStatus = async () => {
        const result = await call('GET', `/orders/${order.id}`, {
          token: customer,
        });
        return result.data.paymentStatus;
      };
      const payment = {
        id: 1,
        transferType: 'in',
        transferAmount: order.totalAmount,
        content: `CK ${order.orderCode}`,
      };

      // Bước 2: các trường hợp KHÔNG được xác nhận
      expect(await sendWebhook(payment, 'khoa-sai')).toBe(401);
      expect(await sendWebhook({ ...payment, id: 2, transferAmount: 1000 })).toBe(200);
      expect(await sendWebhook({ ...payment, id: 3, content: 'an trua' })).toBe(200);
      expect(await getPaymentStatus()).toBe('PENDING');

      // Bước 3: đúng hết. SePay gửi lặp 3 lần cùng lúc cũng chỉ tính một lần
      await Promise.all([1, 2, 3].map(() => sendWebhook(payment)));
      expect(await getPaymentStatus()).toBe('PAID');

      const { data } = await call('GET', '/payments/admin/transactions', {
        token: admin,
      });
      const matched = data.filter((item: any) => item.status === 'MATCHED');
      expect(matched).toHaveLength(1);
    });
  });
});
