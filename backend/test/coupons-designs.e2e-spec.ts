import {
  call,
  createAddress,
  createAdmin,
  createCustomer,
  createProduct,
  runSql,
} from './helpers.js';

const design = {
  designName: 'Áo đội lớp',
  pattern: 'SASH',
  bodyColor: '#111111',
  accentColor: '#E21B2D',
  sleeveColor: '#ffffff',
  customName: 'tấn',
  customNumber: '10',
};

describe('Mã giảm giá và áo thiết kế riêng', () => {
  let admin: string;
  let an: string;
  let anAddress: string;
  let binh: string;
  let binhAddress: string;

  beforeAll(async () => {
    admin = await createAdmin('admin-coupons@example.com');
    an = await createCustomer('an-coupons@example.com');
    anAddress = await createAddress(an);
    binh = await createCustomer('binh-coupons@example.com');
    binhAddress = await createAddress(binh);
  });

  const addToCart = (token: string, body: object) =>
    call('POST', '/carts/me/items', { token, body: { quantity: 1, ...body } });

  const order = (token: string, addressId: string, couponCode?: string) =>
    call('POST', '/orders', { token, body: { addressId, couponCode } });

  async function getUsedCount(code: string) {
    const rows = await runSql(
      'SELECT used_count FROM coupons WHERE code = $1',
      [code],
    );
    return rows[0].used_count;
  }

  describe('mã giảm giá', () => {
    const createCoupon = (body: object) =>
      call('POST', '/coupons', {
        token: admin,
        body: { discountType: 'PERCENT', discountValue: 10, ...body },
      });

    it('khách chỉ thấy mã còn dùng được và mình chưa dùng', async () => {
      // Bước 1: một mã dùng được, ba mã không dùng được
      await createCoupon({ code: 'CONDUNG' });
      await createCoupon({ code: 'HETHAN' });
      await createCoupon({ code: 'HETLUOT', usageLimit: 1 });
      const off = await createCoupon({ code: 'DATAT' });
      await call('PATCH', `/coupons/${off.data.id}`, {
        token: admin,
        body: { isActive: false },
      });
      await runSql(
        "UPDATE coupons SET expires_at = now() - interval '1 day' WHERE code = $1",
        ['HETHAN'],
      );
      await runSql('UPDATE coupons SET used_count = 1 WHERE code = $1', [
        'HETLUOT',
      ]);

      const khach = await createCustomer('xem-ma@example.com');
      const getCodes = async () => {
        const { data } = await call('GET', '/coupons/available', {
          token: khach,
        });
        return data.map((coupon: any) => coupon.code);
      };
      expect((await call('GET', '/coupons/available')).status).toBe(401);
      const codes = await getCodes();
      expect(codes).toContain('CONDUNG');
      expect(codes).not.toContain('HETHAN');
      expect(codes).not.toContain('HETLUOT');
      expect(codes).not.toContain('DATAT');

      // Bước 2: đặt hàng bằng mã đó thì mã biến mất khỏi danh sách
      const { variantId } = await createProduct(admin, 'ao-xem-ma', 2);
      await addToCart(khach, { productVariantId: variantId });
      const address = await createAddress(khach);
      expect((await order(khach, address, 'CONDUNG')).status).toBe(201);
      expect(await getCodes()).not.toContain('CONDUNG');
    });

    it('chỉ admin được tạo, mã sai điều kiện bị từ chối', async () => {
      const body = { code: 'HACK', discountType: 'PERCENT', discountValue: 90 };
      expect((await call('POST', '/coupons', { body })).status).toBe(401);
      expect((await call('POST', '/coupons', { body, token: an })).status).toBe(
        403,
      );
      expect((await call('GET', '/coupons', { token: an })).status).toBe(403);

      expect(
        (await createCoupon({ code: 'QUA100', discountValue: 100 })).status,
      ).toBe(400);
      const fixed = {
        code: 'FIX',
        discountType: 'FIXED',
        discountValue: 50_000,
      };
      expect((await createCoupon(fixed)).status).toBe(400); // thiếu đơn tối thiểu
      expect((await createCoupon({ code: 'trung' })).status).toBe(201);
      expect((await createCoupon({ code: 'TRUNG' })).status).toBe(409);
    });

    it('trừ tiền, mỗi khách dùng một lần, hủy đơn thì dùng lại được', async () => {
      await createCoupon({ code: 'SALE10' });
      const { variantId } = await createProduct(admin, 'ao-giam-gia', 9);

      // Xem trước không tính là đã dùng
      const check = await call('POST', '/coupons/check', {
        token: an,
        body: { code: 'sale10', subtotal: 500_000 },
      });
      expect(check.data).toEqual({ code: 'SALE10', discountAmount: 50_000 });
      expect(await getUsedCount('SALE10')).toBe(0);

      await addToCart(an, { productVariantId: variantId });
      const first = await order(an, anAddress, ' sale10 ');
      expect(first.data.discountAmount).toBe(50_000);
      expect(first.data.totalAmount).toBe(480_000); // 500.000 - 50.000 + 30.000 ship
      expect(first.data.couponCode).toBe('SALE10');
      expect(await getUsedCount('SALE10')).toBe(1);

      // Lần hai bị từ chối và giỏ hàng vẫn còn
      await addToCart(an, { productVariantId: variantId });
      expect((await order(an, anAddress, 'SALE10')).status).toBe(400);
      const cart = await call('GET', '/carts/me', { token: an });
      expect(cart.data.items).toHaveLength(1);

      await call('PATCH', `/orders/${first.data.id}/cancel`, { token: an });
      expect(await getUsedCount('SALE10')).toBe(0);
      expect((await order(an, anAddress, 'SALE10')).status).toBe(201);
    });

    it('còn 1 lượt, hai khách dùng cùng lúc: chỉ một người được', async () => {
      await createCoupon({ code: 'MOTLUOT', usageLimit: 1 });
      const { variantId } = await createProduct(admin, 'ao-mot-luot', 9);
      await addToCart(an, { productVariantId: variantId });
      await addToCart(binh, { productVariantId: variantId });

      const results = await Promise.all([
        order(an, anAddress, 'MOTLUOT'),
        order(binh, binhAddress, 'MOTLUOT'),
      ]);
      const success = results.filter((result) => result.status === 201);
      expect(success).toHaveLength(1);
      expect(await getUsedCount('MOTLUOT')).toBe(1);
    });

    it('tắt mã thì không dùng được nữa', async () => {
      const coupon = await createCoupon({ code: 'TAT' });
      await call('PATCH', `/coupons/${coupon.data.id}`, {
        token: admin,
        body: { isActive: false },
      });
      const check = await call('POST', '/coupons/check', {
        token: an,
        body: { code: 'TAT', subtotal: 500_000 },
      });
      expect(check.status).toBe(400);
    });
  });

  describe('áo thiết kế riêng', () => {
    let customVariantId: string;

    beforeAll(async () => {
      const { productId } = await createProduct(admin, 'ao-tu-thiet-ke', 9);
      const variant = await call(
        'POST',
        `/product-variants/products/${productId}/variants`,
        {
          token: admin,
          body: {
            sku: 'TU-THIET-KE-L',
            versionType: 'CUSTOM',
            size: 'L',
            price: 750_000,
            stockQuantity: 9,
          },
        },
      );
      customVariantId = variant.data.id;
    });

    it('từ chối màu và họa tiết lạ, khách khác không đụng được', async () => {
      const save = (body: object, token = an) =>
        call('POST', '/custom-designs', {
          token,
          body: { ...design, ...body },
        });
      expect((await save({ bodyColor: 'red"/><script>' })).status).toBe(400);
      expect((await save({ pattern: 'LOGO' })).status).toBe(400);

      const { data } = await save({});
      expect(data.customName).toBe('TẤN');
      const path = `/custom-designs/${data.id}`;
      expect(
        (await call('PATCH', path, { token: binh, body: design })).status,
      ).toBe(404);
      expect((await call('DELETE', path, { token: binh })).status).toBe(404);
      const body = {
        productVariantId: customVariantId,
        customDesignId: data.id,
      };
      expect((await addToCart(binh, body)).status).toBe(404);
      expect(
        (await call('GET', '/custom-designs', { token: binh })).data,
      ).toEqual([]);
    });

    it('đặt hàng xong thì đơn giữ bản sao của thiết kế', async () => {
      const { data: saved } = await call('POST', '/custom-designs', {
        token: binh,
        body: design,
      });
      const { data: second } = await call('POST', '/custom-designs', {
        token: binh,
        body: { ...design, designName: 'Mẫu hai' },
      });
      await call('DELETE', '/carts/me', { token: binh });

      // Áo CUSTOM bắt buộc có thiết kế, và mỗi thiết kế là một dòng riêng
      const variant = { productVariantId: customVariantId };
      expect((await addToCart(binh, variant)).status).toBe(400);
      await addToCart(binh, { ...variant, customDesignId: saved.id });
      const cart = await addToCart(binh, {
        ...variant,
        customDesignId: second.id,
      });
      expect(cart.data.items).toHaveLength(2);
      expect(cart.data.items[0].design.pattern).toBe('SASH');

      // Xóa một thiết kế thì dòng đó cũng rời khỏi giỏ
      await call('DELETE', `/custom-designs/${second.id}`, { token: binh });
      const { data: placed } = await order(binh, binhAddress);
      expect(placed.items).toHaveLength(1);

      // Sửa thiết kế sau khi đặt: đơn vẫn như cũ
      await call('PATCH', `/custom-designs/${saved.id}`, {
        token: binh,
        body: { ...design, bodyColor: '#00ff00', customName: 'KHÁC' },
      });
      const { data } = await call('GET', `/orders/${placed.id}`, {
        token: binh,
      });
      expect(data.items[0].customName).toBe('TẤN');
      expect(data.items[0].customNumber).toBe('10');
      expect(data.items[0].design).toEqual({
        pattern: 'SASH',
        bodyColor: '#111111',
        accentColor: '#e21b2d',
        sleeveColor: '#ffffff',
      });
    });
  });

  it('đăng nhập sai 10 lần thì phải chờ, người khác không bị ảnh hưởng', async () => {
    const login = (email: string) =>
      call('POST', '/auth/login', {
        body: { email, password: 'sai-mat-khau' },
      });

    for (let i = 0; i < 10; i++) {
      expect((await login('bi-do-mat-khau@example.com')).status).toBe(401);
    }
    expect((await login('BI-DO-MAT-KHAU@example.com')).status).toBe(429);
    expect((await login('an-coupons@example.com')).status).toBe(401);
  });
});
