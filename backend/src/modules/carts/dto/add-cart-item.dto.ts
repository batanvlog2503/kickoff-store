import {
  IsInt,
  IsNumberString,
  IsObject,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class AddCartItemDto {
  @IsNumberString()
  productVariantId: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10)
  quantity?: number;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  customName?: string;

  @IsOptional()
  @Matches(/^\d{1,3}$/, { message: 'customNumber chỉ gồm 1-3 chữ số' })
  customNumber?: string;

  // Bắt buộc với áo phiên bản CUSTOM
  @IsOptional()
  @IsNumberString()
  customDesignId?: string;
}
