import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type { Payment } from './payment.entity.js';
import { decimalTransformer } from '../common/transformers/decimal.transformer.js';
import { TransactionStatus } from '../modules/payments/enums/payment.enum.js';

// Nhật ký mọi giao dịch ngân hàng SePay gửi tới, kể cả giao dịch không khớp đơn nào
@Entity('payment_transactions')
export class PaymentTransaction {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: string;

  // Mã giao dịch của ngân hàng. UNIQUE: cùng một khoản có thể đọc được nhiều lần,
  // database sẽ chặn từ lần thứ hai
  @Column({ type: 'varchar', length: 100, unique: true })
  reference: string;

  @Column({ name: 'payment_id', type: 'bigint', nullable: true })
  paymentId: string | null;

  @ManyToOne('Payment', { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'payment_id' })
  payment: Payment | null;

  @Column({
    type: 'decimal',
    precision: 15,
    scale: 2,
    transformer: decimalTransformer,
  })
  amount: number;

  @Column({ type: 'text' })
  content: string;

  @Column({ type: 'enum', enum: TransactionStatus })
  status: TransactionStatus;

  // Lý do cần xem lại, để admin đọc
  @Column({ type: 'varchar', length: 255, default: '' })
  note: string;

  // Giữ nguyên dữ liệu gốc để đối chiếu khi có khiếu nại
  @Column({ name: 'raw_payload', type: 'jsonb' })
  rawPayload: object;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}

// CREATE TABLE payment_transactions (
//   id BIGSERIAL PRIMARY KEY,
//   reference VARCHAR(100) NOT NULL UNIQUE,
//   payment_id BIGINT NULL REFERENCES payments(id) ON DELETE SET NULL,
//   amount DECIMAL(15,2) NOT NULL,
//   content TEXT NOT NULL,
//   status payment_transactions_status_enum NOT NULL,
//   note VARCHAR(255) NOT NULL DEFAULT '',
//   raw_payload JSONB NOT NULL,
//   created_at TIMESTAMPTZ NOT NULL DEFAULT now()
// );
// ALTER TABLE payment_transactions ENABLE ROW LEVEL SECURITY;
