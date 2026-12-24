import { IsBoolean } from 'class-validator';

// Chỉ cho bật hoặc tắt. Muốn đổi mức giảm thì tạo mã mới,
// để nhìn lại đơn cũ vẫn biết mã đó từng giảm bao nhiêu
export class UpdateCouponDto {
  @IsBoolean()
  isActive: boolean;
}
