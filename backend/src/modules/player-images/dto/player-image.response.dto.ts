import { Expose, Type } from 'class-transformer';
import { MediaAssetResponseDto } from '../../media-assets/dto/media-asset.response.dto.js';
import { PlayerImageType } from '../enums/player-image-type.enum.js';

export class PlayerImageResponseDto {
  @Expose() id: string;
  @Expose() imageType: PlayerImageType;
  @Expose() isPrimary: boolean;
  @Expose() sortOrder: number;

  @Expose()
  @Type(() => MediaAssetResponseDto)
  mediaAsset: MediaAssetResponseDto;
}
