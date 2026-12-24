import { Expose, Type } from 'class-transformer';
import { ProductVariantSummaryDto } from './product-summary.dto.js';
import { ProductType } from '../enums/product-type.enum.js';
import { ProductStatus } from '../enums/product-status.enum.js';
import { KitDesignResponseDto } from '../../kit-designs/dto/kit-design.response.dto.js';

export class ProductPaginationResponseDto{

    items : ProductResponseDto[]

    total: number;

    limit: number;

    page: number;
}
export class ProductResponseDto {
  @Expose() id: string;
  @Expose() name: string;
  @Expose() slug: string;
  @Expose() description: string | null;
  @Expose() productType: ProductType;
  @Expose() status: ProductStatus;
  @Expose() isFeatured: boolean;
  @Expose() createdAt: Date;

  @Expose()
  @Type(() => KitDesignResponseDto)
  kitDesign: KitDesignResponseDto | null;

  // Hai field này không nằm trong bảng products, service gắn thêm vào
  @Expose()
  @Type(() => ProductVariantSummaryDto)
  variants: ProductVariantSummaryDto[];

  @Expose() imageUrls: string[]; // ảnh chính nằm đầu
}
