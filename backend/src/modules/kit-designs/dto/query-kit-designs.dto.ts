import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNumberString,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import { KitType } from '../enums/kit-type.enum.js';
import { KitDesignType } from '../enums/kit-design-type.enum.js';

export class QueryKitDesignsDto {
  @IsOptional()
  @IsNumberString()
  teamId?: string;

  @IsOptional()
  @IsNumberString()
  seasonId?: string;

  @IsOptional()
  @IsNumberString()
  competitionId?: string;

  @IsOptional()
  @IsEnum(KitType)
  kitType?: KitType;

  @IsOptional()
  @IsEnum(KitDesignType)
  designType?: KitDesignType;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}
