import { Expose, Type } from 'class-transformer';
import { MediaAssetResponseDto } from '../../media-assets/dto/media-asset.response.dto.js';
import { CompetitionType } from '../enums/competition-type.enum.js';

export class CompetitionResponseDto {
  @Expose() id: string;
  @Expose() name: string;
  @Expose() slug: string;
  @Expose() country: string | null;
  @Expose() competitionType: CompetitionType;

  @Expose() description: string | null;
  @Expose() isActive: boolean;

  @Expose()
  @Type(() => MediaAssetResponseDto)
  logoAsset: MediaAssetResponseDto | null;
}
