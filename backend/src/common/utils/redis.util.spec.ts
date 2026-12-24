import { ConfigService } from '@nestjs/config';
import { getRedisUrl } from './redis.util.js';

describe('getRedisUrl', () => {
  it('không cấu hình gì thì dùng Redis ở máy', () => {
    expect(getRedisUrl(new ConfigService({}))).toBe('redis://localhost:6379');
  });

  it('có REDIS_URL thì bỏ qua REDIS_HOST', () => {
    const config = new ConfigService({
      REDIS_URL: 'rediss://default:abc@example.com:6380',
      REDIS_HOST: 'localhost',
    });
    expect(getRedisUrl(config)).toBe('rediss://default:abc@example.com:6380');
  });

  it('mật khẩu có ký tự đặc biệt vẫn ra link đúng', () => {
    const config = new ConfigService({
      REDIS_HOST: 'redis',
      REDIS_PASSWORD: 'a@b/c',
    });
    const url = new URL(getRedisUrl(config));
    expect(url.hostname).toBe('redis');
    expect(decodeURIComponent(url.password)).toBe('a@b/c');
  });
});
