import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumberString,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { KitType } from '../enums/kit-type.enum.js';
import { KitDesignType } from '../enums/kit-design-type.enum.js';

export class CreateKitDesignDto {
  @IsNumberString()
  teamId: string;

  @IsOptional()
  @IsNumberString()
  seasonId?: string;

  @IsOptional()
  @IsNumberString()
  competitionId?: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  name: string;

  @Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/, {
    message: 'slug chỉ gồm chữ thường, số và dấu gạch ngang',
  })
  @MaxLength(220)
  slug: string;

  @IsOptional()
  @IsEnum(KitType)
  kitType?: KitType;

  @IsOptional()
  @IsEnum(KitDesignType)
  designType?: KitDesignType;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  manufacturer?: string;

  @IsOptional()
  @IsInt()
  @Min(1850)
  @Max(2100)
  releaseYear?: number;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;
}
