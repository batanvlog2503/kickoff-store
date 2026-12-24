import { readdir, rm } from 'node:fs/promises';
import { BASE_URL, call, createAdmin, createProduct } from './helpers.js';

// Ảnh PNG nhỏ nhất: 1 điểm ảnh
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
);
const FOLDER = 'uploads/products';

describe('Tải ảnh sản phẩm', () => {
  let admin: string;
  let filesBefore: string[];

  beforeAll(async () => {
    filesBefore = await readdir(FOLDER);
    admin = await createAdmin('admin-upload@example.com');
  });

  // Chỉ xóa đúng những file do test này tạo ra
  afterAll(async () => {
    const files = await readdir(FOLDER);
    const added = files.filter((file) => !filesBefore.includes(file));
    await Promise.all(added.map((file) => rm(`${FOLDER}/${file}`)));
  });

  async function upload(type: string) {
    const form = new FormData();
    form.append('images', new Blob([PNG], { type }), 'ao.png');
    const response = await fetch(`${BASE_URL}/media-assets/products`, {
      method: 'POST',
      headers: { authorization: `Bearer ${admin}` },
      body: form,
    });
    const result: any = await response.json();
    return { status: response.status, data: result.data };
  }

  it('tải lên, gắn vào áo rồi thấy ảnh ở trang cửa hàng', async () => {
    const { productId } = await createProduct(admin, 'ao-co-anh', 1);

    const uploaded = await upload('image/png');
    expect(uploaded.status).toBe(200);

    const added = await call(
      'POST',
      `/product-images/products/${productId}/images`,
      {
        token: admin,
        body: { mediaAssetId: uploaded.data[0].id, isPrimary: true },
      },
    );
    expect(added.status).toBe(201);

    const product = await call('GET', `/products/${productId}`);
    expect(product.status).toBe(200);
    const list = await call('GET', '/products?search=ao-co-anh');
    expect(list.data.items[0].imageUrls).toEqual([uploaded.data[0].publicUrl]);
  });

  it('không nhận file không phải ảnh', async () => {
    expect((await upload('text/html')).status).toBe(400);
  });
});
