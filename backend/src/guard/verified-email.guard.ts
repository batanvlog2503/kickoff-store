import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import type { Request } from 'express';
import { DataSource } from 'typeorm';
import { User } from '../entities/user.entity.js';

// Chỉ cho qua khi tài khoản đã xác nhận email. Đặt SAU JwtAuthGuard.
// Hỏi database chứ không đọc trong token: khách vừa bấm link là đặt hàng được ngay,
// không phải đăng nhập lại
@Injectable()
export class VerifiedEmailGuard implements CanActivate {
  constructor(private readonly dataSource: DataSource) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context
      .switchToHttp()
      .getRequest<Request & { user: { id: string } }>();

    const isVerified = await this.dataSource.manager.existsBy(User, {
      id: request.user.id,
      emailVerified: true,
    });
    if (!isVerified) {
      throw new ForbiddenException('Hãy xác nhận email trước khi đặt hàng');
    }
    return true;
  }
}
