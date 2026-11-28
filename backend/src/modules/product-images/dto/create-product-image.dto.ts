import { IsBoolean, IsEnum, IsNumberString, IsOptional } from 'class-validator';
import { ProductImageType } from '../enums/product-image-type.enum.js';

export class CreateProductImageDto {
  @IsNumberString()
  mediaAssetId: string;

  @IsOptional()
  @IsEnum(ProductImageType)
  imageType?: ProductImageType;

  @IsOptional()
  @IsBoolean()
  isPrimary?: boolean;
}
