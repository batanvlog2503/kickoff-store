import { IsInt, IsOptional, IsString, MaxLength } from 'class-validator';

export class AdjustStockDto {
  // Dương: nhập thêm, âm: xuất/điều chỉnh giảm
  @IsInt()
  delta: number; 
  // là số nguyên thay đối của tồn kho

  @IsOptional()
  @IsString()
  @MaxLength(255)
  reason?: string;

  // lý do điều chỉnh, nhập lô, mới, hàng lỗi, kiểm kê lại
}
