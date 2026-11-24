import { Expose, Type } from 'class-transformer';
import { KitType } from '../enums/kit-type.enum.js';
import { KitDesignType } from '../enums/kit-design-type.enum.js';
import { TeamResponseDto } from '../../teams/dto/team.response.dto.js';
import { SeasonResponseDto } from '../../seasons/dto/season.response.dto.js';
import { CompetitionResponseDto } from '../../competitions/dto/competition.response.dto.js';

export class KitDesignPaginationResponseDto {
  items: KitDesignResponseDto[];

  total: number;

  page: number;

  limit: number;
}
export class KitDesignResponseDto {
  @Expose() id: string;
  @Expose() name: string;
  @Expose() slug: string;
  @Expose() kitType: KitType;
  @Expose() designType: KitDesignType;
  @Expose() manufacturer: string | null;
  @Expose() releaseYear: number | null;
  @Expose() description: string | null;
  @Expose() isHistorical: boolean;
  @Expose() isPublished: boolean;

  @Expose()
  @Type(() => TeamResponseDto)
  team: TeamResponseDto;

  @Expose()
  @Type(() => SeasonResponseDto)
  season: SeasonResponseDto | null;

  @Expose()
  @Type(() => CompetitionResponseDto)
  competition: CompetitionResponseDto | null;
}
