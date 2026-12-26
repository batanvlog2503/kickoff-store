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

// Khách xem các mã đang có, không cho thấy số lượt đã dùng
export class AvailableCouponResponseDto {
  @Expose() code: string;
  @Expose() discountType: DiscountType;
  @Expose() discountValue: number;
  @Expose() minSubtotal: number;
  @Expose() expiresAt: Date | null;
}

export class CheckCouponResponseDto {
  @Expose() code: string;
  @Expose() discountAmount: number;
}
