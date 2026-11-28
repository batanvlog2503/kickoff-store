import { Expose, Type } from 'class-transformer';
import { ProductImageResponseDto } from './product-image.response.dto.js';

export class ProductSummaryDto {
  @Expose() id: string;
  @Expose() name: string;
  @Expose() slug: string;
}

export class ProductImagesByProductResponseDto {
  @Expose()
  @Type(() => ProductSummaryDto)
  product: ProductSummaryDto;

  @Expose()
  @Type(() => ProductImageResponseDto)
  images: ProductImageResponseDto[];
}
