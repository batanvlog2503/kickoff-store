import { Expose } from 'class-transformer';
import {
  PaymentRecordStatus,
  TransactionStatus,
} from '../enums/payment.enum.js';

// Thông tin để khách chuyển khoản
export class PaymentResponseDto {
  @Expose() orderId: string;
  @Expose() paymentCode: string;
  @Expose() amount: number;
  @Expose() status: PaymentRecordStatus;
  @Expose() bankName: string;
  @Expose() accountNumber: string;
  @Expose() qrUrl: string;
}

export class PaymentTransactionResponseDto {
  @Expose() id: string;
  @Expose() sepayTransactionId: string;
  @Expose() paymentId: string | null;
  @Expose() amount: number;
  @Expose() content: string;
  @Expose() status: TransactionStatus;
  @Expose() note: string;
  @Expose() createdAt: Date;
}
