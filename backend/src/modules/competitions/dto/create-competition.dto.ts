import {
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsNumberString,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { CompetitionType } from '../enums/competition-type.enum.js';
import { TeamType } from '../enums/team-type.enum.js';

export class CreateCompetitionDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name: string;

  @Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/, {
    message: 'slug chỉ gồm chữ thường, số và dấu gạch ngang',
  })
  @MaxLength(180)
  slug: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  country?: string;

  @IsOptional()
  @IsEnum(CompetitionType)
  competitionType?: CompetitionType;
  @IsOptional()
  @IsEnum(TeamType)
  teamType?: TeamType;
  @IsOptional()
  @IsNumberString()
  logoAssetId?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
