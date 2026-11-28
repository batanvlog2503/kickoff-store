import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { VersionType } from '../enums/version-type.enum.js';
import { SleeveType } from '../enums/sleeve-type.enum.js';

export class CreateProductVariantDto {
  @Matches(/^[A-Z0-9]+(-[A-Z0-9]+)*$/, {
    message: 'sku chỉ gồm chữ HOA, số và dấu gạch ngang',
  })
  @MaxLength(100)
  sku: string;

  @IsOptional()
  @IsEnum(VersionType)
  versionType?: VersionType;

  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  size: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  color?: string;

  @IsOptional()
  @IsEnum(SleeveType)
  sleeveType?: SleeveType;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(9999999999)
  price: number;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  compareAtPrice?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1000000)
  stockQuantity?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
