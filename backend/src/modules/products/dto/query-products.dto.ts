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
import { ProductType } from '../enums/product-type.enum.js';
import { ProductStatus } from '../enums/product-status.enum.js';

export class QueryProductsDto {
  @IsOptional()
  @IsNumberString()
  kitDesignId?: string;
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
  @IsEnum(ProductType)
  productType?: ProductType;

  // Chỉ có tác dụng ở route admin
  @IsOptional()
  @IsEnum(ProductStatus)
  status?: ProductStatus;

  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  isFeatured?: boolean;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsEnum(['newest', 'name'])
  sort?: 'newest' | 'name';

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
