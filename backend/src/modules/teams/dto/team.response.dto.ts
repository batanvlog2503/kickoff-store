import { Expose, Type } from 'class-transformer';

import { MediaAssetResponseDto } from '../../media-assets/dto/media-asset.response.dto.js';
import { TeamType } from '../enums/team-type.enum.js';

export class TeamResponseDto {
  @Expose() id: string;
  @Expose() name: string;
  @Expose() slug: string;
  @Expose() teamType: TeamType;
  @Expose() country: string | null;
  @Expose() city: string | null;
  @Expose() foundedYear: number | null;
  @Expose() description: string | null;
  @Expose() isActive: boolean;

  @Expose()
  @Type(() => MediaAssetResponseDto)
  logoAsset: MediaAssetResponseDto | null;

  @Expose()
  @Type(() => MediaAssetResponseDto)
  bannerAsset: MediaAssetResponseDto | null;
}

export class TeamPaginationResponseDto {
  items: TeamResponseDto[];

  total: number;

  page: number;
  limit: number;
}
