import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, timingSafeEqual } from 'node:crypto';
import type { Request } from 'express';

const hash = (text: string) => createHash('sha256').update(text).digest();

// SePay không đăng nhập như người dùng, mà gửi header "Authorization: Apikey <mã bí mật>"
// Ai không biết mã này thì không giả được thông báo "đã nhận tiền"
@Injectable()
export class SepayGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const apiKey = this.config.get<string>('SEPAY_API_KEY');
    const request = context.switchToHttp().getRequest<Request>();
    const header = request.headers['authorization'] ?? '';

    // Chưa cấu hình mã thì chặn hết, không được mở cửa mặc định
    // timingSafeEqual: so sánh luôn mất thời gian như nhau, kẻ xấu không đoán dần được mã
    const isValid =
      !!apiKey && timingSafeEqual(hash(header), hash(`Apikey ${apiKey}`));

    if (!isValid) throw new UnauthorizedException('Webhook không hợp lệ');
    return true;
  }
}
