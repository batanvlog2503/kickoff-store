import {
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  Matches,
  Max,
  Min,
} from 'class-validator';
import { DiscountType } from '../enums/discount-type.enum.js';

export class CreateCouponDto {
  @Matches(/^[A-Za-z0-9]{3,30}$/, {
    message: 'Mã gồm 3-30 chữ cái không dấu hoặc số',
  })
  code: string;

  @IsEnum(DiscountType)
  discountType: DiscountType;

  @IsInt()
  @Min(1)
  @Max(100_000_000)
  discountValue: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1_000_000_000)
  minSubtotal?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1_000_000)
  usageLimit?: number;

  @IsOptional()
  @IsDateString()
  expiresAt?: string;
}
