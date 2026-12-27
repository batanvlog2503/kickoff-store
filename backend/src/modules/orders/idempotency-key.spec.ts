import { BadRequestException } from '@nestjs/common';
import { readIdempotencyKey } from './idempotency-key.js';

describe('readIdempotencyKey', () => {
  it('nhận mã do crypto.randomUUID() tạo ra', () => {
    const key = crypto.randomUUID();
    expect(readIdempotencyKey(key)).toBe(key);
  });

  it('không gửi thì trả về null', () => {
    expect(readIdempotencyKey(undefined)).toBeNull();
    expect(readIdempotencyKey('')).toBeNull();
  });

  it('mã quá ngắn, quá dài hoặc có ký tự lạ thì báo lỗi', () => {
    for (const key of ['abc', 'a'.repeat(65), 'ma co dau cach 123456']) {
      expect(() => readIdempotencyKey(key)).toThrow(BadRequestException);
    }
  });
});
