import { OmitType, PartialType } from '@nestjs/mapped-types';
import { CreateProductVariantDto } from './create-product-variant.dto.js';

// Tồn kho chỉ đổi qua API riêng (adjust-stock), không sửa trực tiếp ở đây
export class UpdateProductVariantDto extends PartialType(
  OmitType(CreateProductVariantDto, ['stockQuantity'] as const),
) {}
