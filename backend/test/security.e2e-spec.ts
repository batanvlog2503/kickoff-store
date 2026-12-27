import {
  BASE_URL,
  PASSWORD,
  call,
  createAddress,
  createAdmin,
  createCustomer,
  createProduct,
  placeOrder,
} from './helpers.js';

describe('Bảo mật', () => {
  let admin: string;
  let an: string;
  let binh: string;

  beforeAll(async () => {
    admin = await createAdmin('admin-security@example.com');
    an = await createCustomer('an@example.com');
    binh = await createCustomer('binh@example.com');
  });

  // Mỗi dòng là một lần chạy test
  it.each([
    ['POST', '/products'],
    ['DELETE', '/products/1'],
    ['PATCH', '/product-variants/1/stock'],
    ['GET', '/users/all'],
    ['GET', '/orders/admin'],
    ['GET', '/dashboard'],
    ['GET', '/media-assets'],
    ['GET', '/payments/admin/transactions'],
  ])('%s %s: người lạ 401, khách 403', async (method, path) => {
    const body = method === 'GET' ? undefined : {};
    expect((await call(method, path, { body })).status).toBe(401);
    expect((await call(method, path, { body, token: an })).status).toBe(403);
  });

  it('đăng ký kèm role ADMIN vẫn chỉ là khách', async () => {
    const result = await call('POST', '/users', {
      body: {
        email: 'hacker@example.com',
        password: PASSWORD,
        fullName: 'Hacker',
        role: 'ADMIN',
      },
    });
    expect(result.status).toBe(201);
    expect(result.data.role).toBe('CUSTOMER');
    expect(result.data).not.toHaveProperty('passwordHash');
  });

  it('đăng nhập Google: thiếu mã thì 400, mã giả thì 401', async () => {
    const missing = await call('POST', '/auth/google', { body: {} });
    expect(missing.status).toBe(400);
    const fake = await call('POST', '/auth/google', {
      body: { credential: 'ma.gia.mao' },
    });
    expect(fake.status).toBe(401);
  });

  it('sai email và sai mật khẩu trả về giống hệt nhau', async () => {
    const wrongEmail = await call('POST', '/auth/login', {
      body: { email: 'khong-co@example.com', password: PASSWORD },
    });
    const wrongPassword = await call('POST', '/auth/login', {
      body: { email: 'an@example.com', password: 'sai-mat-khau' },
    });
    expect(wrongEmail.status).toBe(401);
    expect(wrongEmail).toEqual(wrongPassword);
  });

  it('quên mật khẩu không cho biết email có tài khoản hay không', async () => {
    const known = await call('POST', '/auth/forgot-password', {
      body: { email: 'an@example.com' },
    });
    const unknown = await call('POST', '/auth/forgot-password', {
      body: { email: 'khong-co@example.com' },
    });
    expect(known.status).toBe(200);
    expect(unknown).toEqual(known);
  });

  it('không dùng được địa chỉ và đơn hàng của người khác', async () => {
    const { variantId } = await createProduct(admin, 'ao-bao-mat', 5);
    const addressOfAn = await createAddress(an);
    const order = await placeOrder(an, addressOfAn, variantId);

    const stolen = await placeOrder(binh, addressOfAn, variantId);
    expect(stolen.status).toBe(404);

    const orderPath = `/orders/${order.data.id}`;
    expect((await call('GET', orderPath, { token: binh })).status).toBe(404);
    expect((await call('GET', orderPath, { token: an })).status).toBe(200);
  });

  it('chữ lạ trong ô tìm kiếm không phá được câu SQL', async () => {
    const search = encodeURIComponent("' OR 1=1; DROP TABLE products; --");
    const result = await call('GET', `/products?search=${search}`);
    expect(result.status).toBe(200);
    expect(result.data.total).toBe(0);
    expect((await call('GET', '/products')).status).toBe(200);
  });

  it('đăng xuất xong thì token cũ hết dùng được ngay', async () => {
    const token = await createCustomer('logout@example.com');
    expect((await call('GET', '/users/me', { token })).status).toBe(200);
    await call('POST', '/auth/logout', { token });
    expect((await call('GET', '/users/me', { token })).status).toBe(401);
  });

  it('refresh token chỉ dùng được một lần và cần csrf token đúng', async () => {
    const login = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'binh@example.com', password: PASSWORD }),
    });
    const setCookie = login.headers.get('set-cookie') ?? '';
    expect(setCookie).toContain('HttpOnly');

    const cookie = setCookie.split(';')[0];
    const { data }: any = await login.json();
    const refresh = async (csrf: string) => {
      const response = await fetch(`${BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: { cookie, 'x-csrf-token': csrf },
      });
      return response.status;
    };

    expect(await refresh('sai')).toBeGreaterThanOrEqual(400);
    expect(await refresh(data.csrfToken)).toBeLessThan(300);
    expect(await refresh(data.csrfToken)).toBe(401);
  });

  it('mỗi tài khoản tối đa 5 thiết bị, máy lâu không dùng nhất bị đăng xuất', async () => {
    const email = 'nhieu-may@example.com';
    await call('POST', '/users', {
      body: { email, password: PASSWORD, fullName: 'Nhiều Máy' },
    });

    // Mỗi user-agent là một thiết bị. Trả về hàm hỏi "còn đăng nhập không" và hàm làm mới
    async function loginOn(device: string) {
      const headers = { 'content-type': 'application/json', 'user-agent': device };
      const login = await fetch(`${BASE_URL}/auth/login`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ email, password: PASSWORD }),
      });
      let cookie = login.headers.get('set-cookie')!.split(';')[0];
      let { data }: any = await login.json();

      return {
        isAlive: async () =>
          (await call('GET', '/users/me', { token: data.accessToken })).status ===
          200,
        refresh: async () => {
          const response = await fetch(`${BASE_URL}/auth/refresh`, {
            method: 'POST',
            headers: { ...headers, cookie, 'x-csrf-token': data.csrfToken },
          });
          if (response.ok) {
            cookie = response.headers.get('set-cookie')!.split(';')[0];
            data = ((await response.json()) as any).data;
          }
          return response.status;
        },
      };
    }

    // Bước 1: 5 máy đều vào được. Làm mới nhiều lần không được đẩy máy khác ra
    const devices = [];
    for (let i = 1; i <= 5; i++) devices.push(await loginOn(`may-${i}`));
    for (let i = 0; i < 6; i++) expect(await devices[0].refresh()).toBe(200);
    for (const device of devices) expect(await device.isAlive()).toBe(true);

    // Bước 2: máy thứ 6 vào thì máy 2 bị ra, vì máy 1 vừa được dùng
    const sixth = await loginOn('may-6');
    expect(await sixth.isAlive()).toBe(true);
    expect(await devices[0].isAlive()).toBe(true);
    expect(await devices[1].isAlive()).toBe(false);
    expect(await devices[1].refresh()).toBe(401);

    // Bước 3: đăng nhập lại trên máy 3 thì phiên cũ của máy 3 hết dùng được
    const again = await loginOn('may-3');
    expect(await again.isAlive()).toBe(true);
    expect(await devices[2].isAlive()).toBe(false);
    expect(await devices[2].refresh()).toBe(401);
  });
});
