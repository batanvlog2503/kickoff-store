import { Expose, Type } from 'class-transformer';
import { VersionType } from '../enums/version-type.enum.js';
import { SleeveType } from '../enums/sleeve-type.enum.js';

export class VariantProductDto {
  @Expose() id: string;
  @Expose() name: string;
  @Expose() slug: string;
}

// điểu chỉnh kho
export class ProductVariantResponseDto {
  @Expose()
  @Type(() => VariantProductDto)
  product: VariantProductDto;
  @Expose() id: string;
  @Expose() sku: string;
  @Expose() versionType: VersionType;
  @Expose() size: string;
  @Expose() color: string;
  @Expose() sleeveType: SleeveType;
  @Expose() price: number;
  @Expose() compareAtPrice: number | null;
  @Expose() stockQuantity: number;
  @Expose() isActive: boolean;
}

// dùng để công khai
export class PublicVariantResponseDto {
  @Expose() id: string;
  @Expose() sku: string;
  @Expose() versionType: VersionType;
  @Expose() size: string;
  @Expose() color: string;
  @Expose() sleeveType: SleeveType;
  @Expose() price: number;
  @Expose() compareAtPrice: number | null;
  @Expose() inStock: boolean;
}
