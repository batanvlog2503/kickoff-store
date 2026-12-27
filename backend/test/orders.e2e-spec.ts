import { createServer } from 'node:http';
import {
  BASE_URL,
  FAKE_SEPAY_PORT,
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

  // Nhiều request cùng mã tới CÙNG LÚC phải thử bằng PostgreSQL thật:
  // PGlite chỉ có một phiên nên trả lẫn kết quả giữa các kết nối
  describe('idempotency key', () => {
    const addToCart = (token: string, variantId: string) =>
      call('POST', '/carts/me/items', {
        token,
        body: { productVariantId: variantId, quantity: 1 },
      });
    const orderWithKey = (token: string, address: string, key: string) =>
      call('POST', '/orders', {
        token,
        body: { addressId: address },
        headers: { 'idempotency-key': key },
      });

    it('gửi lại cùng mã thì nhận lại đơn cũ, không trừ kho lần nữa', async () => {
      const { variantId } = await createProduct(admin, 'ao-gui-lai', 5);
      const key = crypto.randomUUID();

      await addToCart(customer, variantId);
      const first = await orderWithKey(customer, addressId, key);
      expect(first.status).toBe(201);

      // Giỏ có thêm áo mới, nhưng vẫn là lần đặt cũ nên không được mua áo này
      await addToCart(customer, variantId);
      const again = await orderWithKey(customer, addressId, key);
      expect(again.status).toBe(201);
      expect(again.data.id).toBe(first.data.id);
      expect(await getStock(variantId)).toBe(4);

      // Mã mới là lần đặt mới
      const next = await orderWithKey(customer, addressId, crypto.randomUUID());
      expect(next.status).toBe(201);
      expect(next.data.id).not.toBe(first.data.id);
      expect(await getStock(variantId)).toBe(3);
    });

    it('đặt lỗi thì mã không bị giữ, sửa xong đặt lại được', async () => {
      const { variantId } = await createProduct(admin, 'ao-dat-loi', 1);
      const key = crypto.randomUUID();
      await addToCart(customer, variantId);

      // Người khác vừa mua mất chiếc cuối cùng
      const setStock = (delta: number) =>
        call('PATCH', `/product-variants/${variantId}/stock`, {
          token: admin,
          body: { delta },
        });
      await setStock(-1);
      expect((await orderWithKey(customer, addressId, key)).status).toBe(409);

      await setStock(1);
      expect((await orderWithKey(customer, addressId, key)).status).toBe(201);
    });

    it('hai khách trùng mã vẫn là hai đơn, mã sai dạng thì 400', async () => {
      const { variantId } = await createProduct(admin, 'ao-trung-ma', 5);
      const other = await createCustomer('khach-trung-ma@example.com');
      const otherAddress = await createAddress(other);
      const key = crypto.randomUUID();

      await addToCart(customer, variantId);
      await addToCart(other, variantId);
      expect((await orderWithKey(other, otherAddress, 'abc')).status).toBe(400);

      const mine = await orderWithKey(customer, addressId, key);
      const theirs = await orderWithKey(other, otherAddress, key);
      expect([mine.status, theirs.status]).toEqual([201, 201]);
      expect(theirs.data.id).not.toBe(mine.data.id);
    });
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

  it('web tự hỏi SePay: đủ tiền thì PAID, không ghi trùng, bỏ qua đơn của web khác', async () => {
    const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

    // Bước 1: đặt hai đơn chuyển khoản, chỉ đơn đầu có tiền vào
    async function orderByBank(slug: string) {
      const { variantId } = await createProduct(admin, slug, 2);
      const { data } = await placeOrder(
        customer,
        addressId,
        variantId,
        'BANK_TRANSFER',
      );
      return data;
    }
    const order = await orderByBank('ao-hoi-sepay');
    const waiting = await orderByBank('ao-hoi-sepay-2');

    // Bước 2: bật SePay giả, trả về hai khoản tiền vào
    const requests: { url?: string; token?: string }[] = [];
    const transfers = [
      {
        id: 'uuid-1',
        reference_number: 'FT-KICKOFF',
        amount_in: order.totalAmount,
        transaction_content: `MBVCB.1.${order.orderCode.toLowerCase()}.CT`,
      },
      {
        id: 'uuid-2',
        reference_number: 'FT-WEB-KHAC',
        amount_in: 99_000,
        transaction_content: 'TS261226ABCDE',
      },
    ];
    const fakeSepay = createServer((request, response) => {
      requests.push({
        url: request.url,
        token: request.headers.authorization,
      });
      response.end(JSON.stringify({ data: transfers }));
    });
    await new Promise<void>((done) => {
      fakeSepay.listen(FAKE_SEPAY_PORT, '127.0.0.1', done);
    });

    try {
      // Bước 3: mở trang chuyển khoản của cả hai đơn cho tới khi web hỏi đủ hai lần
      for (let i = 0; i < 20 && requests.length < 2; i++) {
        for (const { id } of [order, waiting]) {
          await call('POST', `/payments/orders/${id}`, { token: customer });
        }
        await wait(700);
      }
      await wait(500); // chờ lần hỏi cuối ghi xong
      expect(requests.length).toBeGreaterThanOrEqual(2);
      expect(requests[0].token).toBe('Bearer token-test');
      expect(requests[0].url).toContain('transfer_type=in');

      // Bước 4: chỉ đơn có tiền vào mới PAID
      const getStatus = async (id: string) =>
        (await call('GET', `/orders/${id}`, { token: customer })).data
          .paymentStatus;
      expect(await getStatus(order.id)).toBe('PAID');
      expect(await getStatus(waiting.id)).toBe('PENDING');

      // Bước 5: hỏi hai lần nhưng chỉ ghi một lần, không ghi tiền của web khác
      const { data } = await call('GET', '/payments/admin/transactions', {
        token: admin,
      });
      const references = data.map((item: any) => item.reference);
      expect(references.filter((x: string) => x === 'FT-KICKOFF')).toHaveLength(
        1,
      );
      expect(references).not.toContain('FT-WEB-KHAC');
    } finally {
      fakeSepay.close();
    }
  }, 40_000);
});
