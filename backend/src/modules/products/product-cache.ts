import type { Cache } from 'cache-manager';
import { randomUUID } from 'node:crypto';

// Giữ sẵn danh sách áo trong Redis để không phải hỏi Supabase mỗi lần có người mở web.
//
// Mỗi bản lưu gắn với một "phiên bản". Dữ liệu áo thay đổi thì chỉ cần đổi phiên bản:
// các bản cũ không ai đọc nữa và tự hết hạn. Request đang tải dở cũng không gây sai,
// vì nó ghi vào phiên bản cũ.
const VERSION_KEY = 'product-list:version';
const ONE_HOUR_MS = 60 * 60 * 1000;

export async function clearProductCache(cache: Cache): Promise<void> {
  await cache.set(VERSION_KEY, randomUUID());
}

// Có bản lưu thì trả về luôn, chưa có thì gọi load() rồi lưu lại
export async function readProductCache<T extends { items: unknown[] }>(
  cache: Cache,
  name: string,
  load: () => Promise<T>,
): Promise<T> {
  const version = (await cache.get<string>(VERSION_KEY)) ?? 'first';
  const key = `product-list:${version}:${name}`;

  const saved = await cache.get<T>(key);
  if (saved) return saved;

  const result = await load();
  // Shop chưa có áo nào thì không lưu: nạp dữ liệu mẫu xong phải thấy áo ngay
  if (result.items.length > 0) await cache.set(key, result, ONE_HOUR_MS);
  return result;
}
