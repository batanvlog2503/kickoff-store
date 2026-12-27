import { Client } from 'pg';

export const APP_PORT = 3997;
export const DATABASE_PORT = 5497;
export const BASE_URL = `http://127.0.0.1:${APP_PORT}/v1/api`;
export const SEPAY_KEY = 'khoa-test';
export const FAKE_MAIL_PORT = 5596; // máy chủ mail giả, test tự bật khi cần
export const FAKE_SEPAY_PORT = 5597; // SePay giả, test tự bật khi cần
export const PASSWORD = 'Abc12345@';

type Options = {
  token?: string;
  body?: unknown;
  headers?: Record<string, string>;
};

// Gọi API, trả về mã HTTP và data
export async function call(
  method: string,
  path: string,
  { token, body, headers }: Options = {},
) {
  const response = await fetch(BASE_URL + path, {
    method,
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const result: any = await response.json();
  return {
    status: response.status,
    data: result.data,
    message: result.message,
  };
}

// Chạy SQL thẳng vào database tạm, chỉ dùng cho việc mà API không cho làm
export async function runSql(sql: string, params: unknown[] = []) {
  const client = new Client({
    host: '127.0.0.1',
    port: DATABASE_PORT,
    user: 'postgres',
    password: 'postgres',
    database: 'postgres',
  });
  await client.connect();
  const result = await client.query(sql, params);
  await client.end();
  return result.rows;
}

// Đăng ký, coi như đã xác nhận email, rồi đăng nhập. Trả về access token
export async function createCustomer(email: string) {
  await call('POST', '/users', {
    body: { email, password: PASSWORD, fullName: 'Khách Test' },
  });
  await runSql('UPDATE users SET email_verified = true WHERE email = $1', [
    email,
  ]);
  const login = await call('POST', '/auth/login', {
    body: { email, password: PASSWORD },
  });
  return login.data.accessToken as string;
}

export async function createAdmin(email: string) {
  await createCustomer(email);
  await runSql(`UPDATE users SET role = 'ADMIN' WHERE email = $1`, [email]);
  const login = await call('POST', '/auth/login', {
    body: { email, password: PASSWORD },
  });
  return login.data.accessToken as string;
}

// Tạo một áo đang bán, trả về id của áo và của size M
export async function createProduct(
  token: string,
  slug: string,
  stock: number,
) {
  const product = await call('POST', '/products', {
    token,
    body: { name: `Áo ${slug}`, slug },
  });
  const variant = await call(
    'POST',
    `/product-variants/products/${product.data.id}/variants`,
    {
      token,
      body: {
        sku: `${slug.toUpperCase()}-M`,
        size: 'M',
        price: 500_000,
        stockQuantity: stock,
      },
    },
  );
  return {
    productId: product.data.id as string,
    variantId: variant.data.id as string,
  };
}

export async function createAddress(token: string) {
  const address = await call('POST', '/user-addresses', {
    token,
    body: {
      recipientName: 'Khách Test',
      phone: '0901234567',
      province: 'TP.HCM',
      district: 'Quận 1',
      ward: 'Bến Nghé',
      addressLine: '1 Lê Lợi',
    },
  });
  return address.data.id as string;
}

// Bỏ một áo vào giỏ rồi đặt hàng
export async function placeOrder(
  token: string,
  addressId: string,
  variantId: string,
  paymentMethod = 'COD',
) {
  await call('POST', '/carts/me/items', {
    token,
    body: { productVariantId: variantId, quantity: 1 },
  });
  return call('POST', '/orders', { token, body: { addressId, paymentMethod } });
}

export async function getStock(variantId: string): Promise<number> {
  const rows = await runSql(
    'SELECT stock_quantity FROM product_variants WHERE id = $1',
    [variantId],
  );
  return rows[0].stock_quantity;
}
