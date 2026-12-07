import { Type } from 'class-transformer';
import { IsInt, IsOptional, Min } from 'class-validator';

// Query phân trang danh sách yêu thích: ?page=1&limit=10
export class QueryWishlistDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number;
}
