import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import type { Order } from './order.entity.js';
import { decimalTransformer } from '../common/transformers/decimal.transformer.js';
import { PaymentRecordStatus } from '../modules/payments/enums/payment.enum.js';

// Khoản cần thanh toán của một đơn chuyển khoản. Mỗi đơn có tối đa một khoản
@Entity('payments')
export class Payment {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: string;

  @Column({ name: 'order_id', type: 'bigint', unique: true })
  orderId: string;

  @ManyToOne('Order', { nullable: false })
  @JoinColumn({ name: 'order_id' })
  order: Order;

  // Khách ghi mã này vào nội dung chuyển khoản. Dùng luôn mã đơn cho dễ tra
  @Column({ name: 'payment_code', type: 'varchar', length: 50, unique: true })
  paymentCode: string;

  @Column({
    type: 'decimal',
    precision: 12,
    scale: 2,
    transformer: decimalTransformer,
  })
  amount: number;

  @Column({
    type: 'enum',
    enum: PaymentRecordStatus,
    default: PaymentRecordStatus.PENDING,
  })
  status: PaymentRecordStatus;

  @Column({ name: 'paid_at', type: 'timestamptz', nullable: true })
  paidAt: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}

// CREATE TABLE payments (
//   id BIGSERIAL PRIMARY KEY,
//   order_id BIGINT NOT NULL UNIQUE REFERENCES orders(id),
//   payment_code VARCHAR(50) NOT NULL UNIQUE,
//   amount DECIMAL(12,2) NOT NULL,
//   status payments_status_enum NOT NULL DEFAULT 'PENDING',
//   paid_at TIMESTAMPTZ NULL,
//   created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
//   updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
// );
// ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
