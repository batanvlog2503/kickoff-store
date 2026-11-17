import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { ROLES_KEY } from '../decorators/roles.decorators.js';
import { UserRole } from '../modules/users/enums/user.enum.js';
import { AuthUser } from '../modules/auth/auth.interface.js';
// @UseGuards(JwtAuthGuard, RolesGuard): gắn các guard chạy trước route

// Guard là người kiểm tra. Khi có request, chúng chạy theo thứ tự từ trái sang phải:
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    // Route không gắn @Roles() thì cho qua (chỉ cần đăng nhập)
    if (!requiredRoles || requiredRoles.length === 0) return true;

    const request = context.switchToHttp().getRequest<Request>();
    const user = request.user as AuthUser | undefined;

    if (!user) {
      throw new UnauthorizedException('Chưa xác thực');
    }

    if (!requiredRoles.includes(user.role)) {
      throw new ForbiddenException('Bạn không có quyền truy cập chức năng này');
    }

    return true;
  }
}