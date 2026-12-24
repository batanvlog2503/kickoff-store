import { Expose } from 'class-transformer';
import { DiscountType } from '../enums/discount-type.enum.js';

export class CouponResponseDto {
  @Expose() id: string;
  @Expose() code: string;
  @Expose() discountType: DiscountType;
  @Expose() discountValue: number;
  @Expose() minSubtotal: number;
  @Expose() usageLimit: number | null;
  @Expose() usedCount: number;
  @Expose() expiresAt: Date | null;
  @Expose() isActive: boolean;
}

export class CheckCouponResponseDto {
  @Expose() code: string;
  @Expose() discountAmount: number;
}
