import { startFakeMailServer } from './fake-mail-server.js';
import {
  PASSWORD,
  SEPAY_KEY,
  call,
  createAddress,
  createAdmin,
  createCustomer,
  createProduct,
  placeOrder,
} from './helpers.js';

describe('Xác nhận email và thư về đơn hàng', () => {
  let mailServer: Awaited<ReturnType<typeof startFakeMailServer>>;
  let admin: string;
  let variantId: string;

  beforeAll(async () => {
    mailServer = await startFakeMailServer();
    admin = await createAdmin('admin-mails@example.com');
    ({ variantId } = await createProduct(admin, 'ao-gui-thu', 20));
  });
  afterAll(() => mailServer.stop());

  it('chưa xác nhận email thì không đặt được hàng, bấm link xong thì được', async () => {
    // Bước 1: đăng ký như khách thật
    const email = 'chua-xac-nhan@example.com';
    const signUp = await call('POST', '/users', {
      // Cố tự đánh dấu đã xác nhận thì cũng không được
      body: { email, password: PASSWORD, fullName: 'Mới', emailVerified: true },
    });
    expect(signUp.data.emailVerified).toBe(false);
    const login = await call('POST', '/auth/login', {
      body: { email, password: PASSWORD },
    });
    const token = login.data.accessToken;
    const address = await createAddress(token);
    expect((await placeOrder(token, address, variantId)).status).toBe(403);

    // Bước 2: mã sai bị từ chối, mã trong thư thì được. Bấm lần hai vẫn báo thành công
    const verify = (code: string) =>
      call('POST', '/users/verify-email', { body: { token: code } });
    expect((await verify('0'.repeat(64))).status).toBe(400);
    const mail = await mailServer.waitFor(email, 'verify-email?token=');
    const code = mail.text.match(/token=([0-9a-f]{64})/)![1];
    expect((await verify(code)).status).toBe(200);
    expect((await verify(code)).status).toBe(200);

    // Bước 3: đặt được ngay, không phải đăng nhập lại
    const me = await call('GET', '/users/me', { token });
    expect(me.data.emailVerified).toBe(true);
    const order = await call('POST', '/orders', {
      token,
      body: { addressId: address },
    });
    expect(order.status).toBe(201);
    const resend = await call('POST', '/users/me/resend-verification', {
      token,
    });
    expect(resend.status).toBe(400); // xác nhận rồi thì thôi
  });

  it('gửi lại thư xác nhận: phải cách nhau 1 phút', async () => {
    const email = 'gui-lai@example.com';
    await call('POST', '/users', {
      body: { email, password: PASSWORD, fullName: 'Gửi Lại' },
    });
    const login = await call('POST', '/auth/login', {
      body: { email, password: PASSWORD },
    });
    const resend = () =>
      call('POST', '/users/me/resend-verification', {
        token: login.data.accessToken,
      });
    expect((await resend()).status).toBe(200);
    expect((await resend()).status).toBe(429);
    expect((await call('POST', '/users/me/resend-verification')).status).toBe(
      401,
    );
  });

  it('gửi thư khi đặt hàng, nhận tiền và hủy đơn', async () => {
    const email = 'nhan-thu@example.com';
    const token = await createCustomer(email);
    const address = await createAddress(token);
    const countMails = (code: string, words: string) =>
      mailServer.mails.filter(
        (mail) => mail.text.includes(code) && mail.text.includes(words),
      ).length;

    // Đơn chuyển khoản: gửi hai lần cùng idempotency key cũng chỉ có một thư
    await call('POST', '/carts/me/items', {
      token,
      body: { productVariantId: variantId, quantity: 1 },
    });
    const send = () =>
      call('POST', '/orders', {
        token,
        body: { addressId: address, paymentMethod: 'BANK_TRANSFER' },
        headers: { 'idempotency-key': 'thu-gui-thu-0123456789' },
      });
    const { data: bank } = await send();
    expect((await send()).data.id).toBe(bank.id);
    const placed = await mailServer.waitFor(email, bank.orderCode);
    expect(placed.text).toContain('đang chờ chuyển khoản');
    expect(placed.text).toContain(`/orders/${bank.id}`);

    // Tiền vào: SePay báo hai lần cũng chỉ có một thư
    await call('POST', `/payments/orders/${bank.id}`, { token });
    const transfer = {
      id: 9901,
      referenceCode: 'THU-1',
      transferType: 'in',
      transferAmount: bank.totalAmount,
      content: bank.orderCode,
    };
    for (let i = 0; i < 2; i++) {
      await call('POST', '/payments/webhooks/sepay', {
        body: transfer,
        headers: { authorization: `Apikey ${SEPAY_KEY}` },
      });
    }
    await mailServer.waitFor(email, 'đã nhận được tiền');

    // Khách tự hủy một đơn, cửa hàng hủy đơn đã trả tiền
    const { data: cod } = await placeOrder(token, address, variantId);
    await call('PATCH', `/orders/${cod.id}/cancel`, { token });
    await mailServer.waitFor(email, 'Bạn đã hủy đơn hàng này');
    await call('PATCH', `/orders/admin/${bank.id}/status`, {
      token: admin,
      body: { status: 'CANCELLED' },
    });
    const refund = await mailServer.waitFor(email, 'để được hoàn tiền');
    expect(refund.text).toContain('Cửa hàng đã hủy');

    expect(countMails(bank.orderCode, 'đang chờ chuyển khoản')).toBe(1);
    expect(countMails(bank.orderCode, 'đã nhận được tiền')).toBe(1);
  });
});
