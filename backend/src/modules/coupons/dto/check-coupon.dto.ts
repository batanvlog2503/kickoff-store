import { IsNumber, IsString, MaxLength, Min } from 'class-validator';

export class CheckCouponDto {
  @IsString()
  @MaxLength(30)
  code: string;

  // Chỉ để xem trước số tiền giảm. Lúc đặt hàng backend tự tính lại từ giỏ
  @IsNumber()
  @Min(0)
  subtotal: number;
}
