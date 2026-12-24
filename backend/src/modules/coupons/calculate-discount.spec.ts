import { calculateDiscount } from './calculate-discount.js';
import { DiscountType } from './enums/discount-type.enum.js';

describe('calculateDiscount', () => {
  // Mã giảm 10%, dùng được cho mọi đơn. Mỗi test chỉ sửa phần nó cần
  const coupon = {
    discountType: DiscountType.PERCENT,
    discountValue: 10,
    minSubtotal: 0,
    usageLimit: null,
    usedCount: 0,
    expiresAt: null,
    isActive: true,
  };

  it('giảm theo phần trăm, làm tròn xuống', () => {
    expect(calculateDiscount(coupon, 500_000)).toBe(50_000);
    expect(calculateDiscount(coupon, 99_999)).toBe(9_999);
  });

  it('giảm số tiền cố định', () => {
    const fixed = {
      ...coupon,
      discountType: DiscountType.FIXED,
      discountValue: 50_000,
      minSubtotal: 300_000,
    };
    expect(calculateDiscount(fixed, 300_000)).toBe(50_000);
    expect(() => calculateDiscount(fixed, 299_999)).toThrow('đơn từ');
  });

  it('không dùng được mã đã tắt, hết hạn hoặc hết lượt', () => {
    const now = new Date('2026-12-24');
    expect(() =>
      calculateDiscount({ ...coupon, isActive: false }, 1000, now),
    ).toThrow('ngừng');
    expect(() =>
      calculateDiscount({ ...coupon, expiresAt: now }, 1000, now),
    ).toThrow('hết hạn');
    expect(() =>
      calculateDiscount({ ...coupon, usageLimit: 5, usedCount: 5 }, 1000, now),
    ).toThrow('hết lượt');
  });
});
