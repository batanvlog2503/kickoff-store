// dto/create-order.dto.ts
import {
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

  @IsOptional()
  @IsEnum(PaymentMethod)
  paymentMethod?: PaymentMethod;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  customerNote?: string;
}
