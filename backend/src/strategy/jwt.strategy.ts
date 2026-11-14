import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../modules/users/users.service.js';
import { IJwtPayload, ISessionData } from '../modules/auth/auth.interface.js';

import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { UserRole } from '../modules/users/enums/user.enum.js';
import type { Cache } from 'cache-manager';

export interface AuthUser {
  id: string;
  role: UserRole;
  sessionId: string;
}
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    config: ConfigService,
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>('JWT_ACCESS_SECRET'),
    });
  }

  async validate(payload: IJwtPayload): Promise<AuthUser> {
    const session = await this.cacheManager.get<ISessionData>(
      `session:${payload.sid}:${payload.role}`,
    );
    if (!session || session.isRevoked) {
      throw new UnauthorizedException('Phiên đăng nhập đã bị thu hồi');
    }
    return { id: payload.sub, role: payload.role, sessionId: payload.sid };
  }
}

//   1. Lấy token từ Authorization
//         ↓
// 2. Kiểm tra JWT signature bằng secretOrKey
//         ↓
// 3. Kiểm tra expiration
//         ↓
// 4. Token hợp lệ
//         ↓
// 5. gọi validate(request, payload)

// token hợp lệ mới gọi validate
