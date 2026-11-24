import { Expose, Type } from 'class-transformer';
import { PlayerImageResponseDto } from './player-image.response.dto.js';

export class PlayerSummaryDto {
  @Expose() id: string;
  @Expose() fullName: string;
  @Expose() slug: string;
  @Expose() nationality: string | null;
}
export class PlayerImagesByPlayerResponseDto {
  @Expose()
  @Type(() => PlayerSummaryDto)
  player: PlayerSummaryDto;

  @Expose()
  @Type(() => PlayerImageResponseDto)
  images: PlayerImageResponseDto[];
}
