import { BadRequestException } from '@nestjs/common';

// Chữ, số, gạch nối, gạch dưới, dài 16 tới 64 ký tự (crypto.randomUUID() dài 36)
const KEY_PATTERN = /^[A-Za-z0-9_-]{16,64}$/;

// Đọc header "Idempotency-Key" mà frontend gửi kèm khi đặt hàng.
// Không gửi thì trả về null: vẫn đặt được, chỉ là gửi lại sẽ không được nhận ra
export function readIdempotencyKey(header?: string): string | null {
  if (!header) return null;
  if (!KEY_PATTERN.test(header)) {
    throw new BadRequestException('Idempotency-Key không hợp lệ');
  }
  return header;
}
