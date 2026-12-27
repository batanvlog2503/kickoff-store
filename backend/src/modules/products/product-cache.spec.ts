import type { Cache } from 'cache-manager';
import { clearProductCache, readProductCache } from './product-cache.js';

// Redis giả, chỉ có hai việc mà code dùng tới
function createFakeCache() {
  const data = new Map<string, unknown>();
  return {
    get: async (key: string) => data.get(key),
    set: async (key: string, value: unknown) => data.set(key, value),
  } as unknown as Cache;
}

describe('product cache', () => {
  it('lần hai không tải lại, xóa cache thì tải lại', async () => {
    const cache = createFakeCache();
    const load = vi.fn(async () => ({ items: ['áo'] }));

    await readProductCache(cache, 'trang-1', load);
    const second = await readProductCache(cache, 'trang-1', load);
    expect(second.items).toEqual(['áo']);
    expect(load).toHaveBeenCalledTimes(1);

    await clearProductCache(cache);
    await readProductCache(cache, 'trang-1', load);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('dữ liệu đổi trong lúc đang tải thì bản cũ không được dùng lại', async () => {
    const cache = createFakeCache();
    await readProductCache(cache, 'trang-1', async () => {
      await clearProductCache(cache); // admin vừa sửa giá đúng lúc này
      return { items: ['giá cũ'] };
    });
    const load = async () => ({ items: ['giá mới'] });
    const result = await readProductCache(cache, 'trang-1', load);
    expect(result.items).toEqual(['giá mới']);
  });

  it('shop chưa có áo thì không lưu lại', async () => {
    const cache = createFakeCache();
    await readProductCache(cache, 'trang-1', async () => ({ items: [] }));
    const load = async () => ({ items: ['áo vừa nạp'] });
    const result = await readProductCache(cache, 'trang-1', load);
    expect(result.items).toEqual(['áo vừa nạp']);
  });
});
