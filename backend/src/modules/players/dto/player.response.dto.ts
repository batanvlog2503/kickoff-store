import { Expose, Type } from 'class-transformer';
import { MediaAssetResponseDto } from '../../media-assets/dto/media-asset.response.dto.js';

export class PlayerResponseDto {
  @Expose() id: string;
  @Expose() fullName: string;
  @Expose() slug: string;
  @Expose() nationality: string | null;
  @Expose() dateOfBirth: string | null;
  @Expose() description: string | null;

  @Expose()
  @Type(() => MediaAssetResponseDto)
  portraitAsset: MediaAssetResponseDto | null;
}

export class PlayerPaginationResponseDto {
  items: PlayerResponseDto[];

  total: number;

  page: number;
  limit: number;
}
