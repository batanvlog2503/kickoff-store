import { CACHE_MANAGER } from '@nestjs/cache-manager';
import {
  CallHandler,
  ExecutionContext,
  Inject,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import type { Cache } from 'cache-manager';
import type { Request } from 'express';
import { Observable, mergeMap } from 'rxjs';
import { clearProductCache } from '../../modules/products/product-cache.js';

// Gắn lên controller nào có thể làm đổi thông tin áo: tên, giá, ảnh, tồn kho.
// Ghi thành công thì xóa danh sách áo đã lưu, xong mới trả lời,
// nên người vừa sửa tải lại là thấy ngay
@Injectable()
export class ClearProductCacheInterceptor implements NestInterceptor {
  constructor(@Inject(CACHE_MANAGER) private readonly cache: Cache) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<Request>();
    if (request.method === 'GET') return next.handle();

    return next.handle().pipe(
      mergeMap(async (result: unknown) => {
        await clearProductCache(this.cache);
        return result;
      }),
    );
  }
}
