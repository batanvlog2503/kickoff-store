import { Expose, Type } from 'class-transformer';
import { ProductResponseDto } from '../../products/dto/product.response.dto.js';

// Một sản phẩm trong danh sách yêu thích
export class WishlistItemResponseDto {
  @Expose() productId: string;

  // Thời điểm khách bấm thích
  @Expose() createdAt: Date;

  @Expose()
  @Type(() => ProductResponseDto)
  product: ProductResponseDto;
}

// Danh sách yêu thích có phân trang
export class WishlistResponseDto {
  @Expose()
  @Type(() => WishlistItemResponseDto)
  items: WishlistItemResponseDto[];

  @Expose() page: number;
  @Expose() limit: number;
  @Expose() total: number;
  @Expose() totalPages: number;
}

// Kết quả sau khi thêm/bỏ yêu thích
export class WishlistStatusResponseDto {
  @Expose() productId: string;
  @Expose() isWishlisted: boolean;
}
