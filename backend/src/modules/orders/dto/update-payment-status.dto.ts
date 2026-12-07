// dto/update-payment-status.dto.ts
import { IsEnum } from 'class-validator';
import { PaymentStatus } from '../enums/payment-status.enum.js';

export class UpdatePaymentStatusDto {
  @IsEnum(PaymentStatus)
  paymentStatus: PaymentStatus;
}
