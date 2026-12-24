import { ConfigService } from '@nestjs/config';

// Địa chỉ Redis, dùng chung cho cache (phiên đăng nhập) và hàng đợi gửi mail
export function getRedisUrl(config: ConfigService): string {
  // Có link sẵn thì dùng luôn. rediss:// (hai chữ s) là kết nối có mã hóa
  const url = config.get<string>('REDIS_URL');
  if (url) return url;

  const host = config.get<string>('REDIS_HOST', 'localhost');
  const port = config.get<string>('REDIS_PORT', '6379');
  const password = config.get<string>('REDIS_PASSWORD');

  // encodeURIComponent: mật khẩu có ký tự như @ hoặc / sẽ không làm hỏng link
  const login = password ? `:${encodeURIComponent(password)}@` : '';
  return `redis://${login}${host}:${port}`;
}
