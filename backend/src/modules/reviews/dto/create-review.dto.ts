import {
  IsInt,
  IsNumberString,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateReviewDto {
  @IsNumberString()
  orderItemId: string; // món hàng đã mua

  @IsInt({ message: 'Số sao phải là số nguyên' })
  @Min(1, { message: 'Ít nhất 1 sao' })
  @Max(5, { message: 'Nhiều nhất 5 sao' })
  rating: number;

  @IsOptional()
  @IsString()
  @MaxLength(1000, { message: 'Nhận xét tối đa 1000 ký tự' })
  comment?: string;
}
