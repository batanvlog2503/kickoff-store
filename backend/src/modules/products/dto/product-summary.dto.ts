import { Expose } from 'class-transformer';
import { VersionType } from '../../product-variants/enums/version-type.enum.js';

// Một lựa chọn size và phiên bản, đủ để giao diện hiện giá và nút chọn
export class ProductVariantSummaryDto {
  @Expose() id: string;
  @Expose() versionType: VersionType;
  @Expose() size: string;
  @Expose() price: number;
  @Expose() compareAtPrice: number | null;
  @Expose() inStock: boolean;
}
