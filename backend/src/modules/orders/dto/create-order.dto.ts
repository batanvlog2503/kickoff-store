// dto/create-order.dto.ts
import {
  ArrayMaxSize,
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsEnum,
  IsNumberString,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { PaymentMethod } from '../enums/payment-method.enum.js';

export class CreateOrderDto {
  @IsNumberString()
  addressId: string;

  // Các dòng giỏ hàng muốn mua. Không gửi thì mua cả giỏ.
  // Gửi lên thì chỉ mua các dòng này, phần còn lại giữ nguyên trong giỏ.
  @IsOptional()
  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique()
  @ArrayMaxSize(100)
  @IsNumberString({}, { each: true })
  cartItemIds?: string[];

  @IsOptional()
  @IsEnum(PaymentMethod)
  paymentMethod?: PaymentMethod;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  couponCode?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  customerNote?: string;
}
