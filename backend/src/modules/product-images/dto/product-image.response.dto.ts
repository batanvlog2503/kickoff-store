import { Expose, Type } from 'class-transformer';
import { MediaAssetResponseDto } from '../../media-assets/dto/media-asset.response.dto.js';
import { ProductImageType } from '../enums/product-image-type.enum.js';

export class ProductImageResponseDto {
  @Expose() id: string;
  @Expose() imageType: ProductImageType;
  @Expose() sortOrder: number;
  @Expose() isPrimary: boolean;

  @Expose()
  @Type(() => MediaAssetResponseDto)
  mediaAsset: MediaAssetResponseDto;
}
