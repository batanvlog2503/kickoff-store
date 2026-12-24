import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Request } from 'express';

// Chặn dò mật khẩu: thử quá nhiều lần trong một phút thì phải chờ.
// Số lần cho phép khai báo ở ThrottlerModule trong auth.module.ts
@Injectable()
export class LoginThrottlerGuard extends ThrottlerGuard {
  // Đếm theo IP và email. Chỉ đếm theo IP thì cả quán net bị chặn vì một người,
  // chỉ đếm theo email thì người lạ cố tình thử sai để khóa bạn
  protected async getTracker(request: Request): Promise<string> {
    const email = String(request.body?.email ?? '').toLowerCase();
    return `${request.ip}-${email}`;
  }

  protected async throwThrottlingException(): Promise<void> {
    throw new HttpException(
      'Bạn thử quá nhiều lần, vui lòng chờ một phút rồi thử lại',
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
}
