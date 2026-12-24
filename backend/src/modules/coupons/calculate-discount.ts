import { BadRequestException } from '@nestjs/common';
import type { Coupon } from '../../entities/coupon.entity.js';
import { DiscountType } from './enums/discount-type.enum.js';

type CouponRule = Pick<
  Coupon,
  | 'discountType'
  | 'discountValue'
  | 'minSubtotal'
  | 'usageLimit'
  | 'usedCount'
  | 'expiresAt'
  | 'isActive'
>;

// Kiểm tra mã và tính số tiền giảm.
// Hàm này không đụng tới database nên rất dễ viết test
export function calculateDiscount(
  coupon: CouponRule,
  subtotal: number,
  now = new Date(),
): number {
  if (!coupon.isActive) {
    throw new BadRequestException('Mã giảm giá đã ngừng áp dụng');
  }
  if (coupon.expiresAt && coupon.expiresAt <= now) {
    throw new BadRequestException('Mã giảm giá đã hết hạn');
  }
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
    throw new BadRequestException('Mã giảm giá đã hết lượt dùng');
  }
  if (subtotal < coupon.minSubtotal) {
    throw new BadRequestException(
      `Mã chỉ dùng cho đơn từ ${coupon.minSubtotal.toLocaleString('vi-VN')}đ`,
    );
  }

  if (coupon.discountType === DiscountType.FIXED) return coupon.discountValue;
  // Làm tròn xuống đến đồng, không có tiền lẻ
  return Math.floor((subtotal * coupon.discountValue) / 100);
}
