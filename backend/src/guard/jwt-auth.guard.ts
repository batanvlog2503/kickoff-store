import {
  ExecutionContext,
  Inject,
  Injectable,
  SetMetadata,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Reflector } from '@nestjs/core';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import type { Request } from 'express';
import { Observable } from 'rxjs';

const GUARD_KEY = 'guard_type';

export interface IRequestWithGuardType extends Request {
  GuardType?: string | string[];
}

// chạy trước khi request vào được controler
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(
    private readonly reflector: Reflector,

    @Inject(CACHE_MANAGER)
    private cacheManager: Cache,
  ) {
    super();
  }

  // canActivate là nơi quueeys định được đi vào controller không
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requireGuard = this.reflector.getAllAndOverride<string | string[]>(
      GUARD_KEY,
      [context.getHandler(), context.getClass()],
    );

    const request = context.switchToHttp().getRequest<IRequestWithGuardType>();

    request.GuardType = requireGuard;

    const token = this.extractTokenFromHeader(request);

    if (token) {
      const isBlackListed = await this.checkTokenBlackList(token);

      if (isBlackListed) {
        throw new UnauthorizedException('AccessToken không hợp lệ');
      }
    }

    return (await super.canActivate(context)) as boolean;
  }

  private extractTokenFromHeader(request: Request): string | undefined {
    const authHeader = request.headers['authorization'];

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return undefined;
    }

    return authHeader.substring(7);
  }

  private async checkTokenBlackList(token: string): Promise<boolean> {
    const blackListed = await this.cacheManager.get<boolean>(
      `blacklist:token:${token}`,
    );

    return blackListed ?? false;
  }

  handleRequest<TUser = any>(
    err: any,
    user: any,
    info: any,
    context: ExecutionContext,
    status?: any,
  ): TUser {
    if (err || !user) {
      throw (
        err || new UnauthorizedException('Token không hợp lệ hoặc đã hết hạn')
      );
    }

    return user;
  }
}

export const GuardType = (guard: string | string[]) =>
  SetMetadata(GUARD_KEY, guard); // thêm guardType vào reqeuset
