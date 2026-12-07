import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { decimalTransformer } from '../common/transformers/decimal.transformer.js';
import type { User } from './user.entity.js';
import { OrderStatus } from '../modules/orders/enums/order-status.enum.js';
import { PaymentMethod } from '../modules/orders/enums/payment-method.enum.js';
import { PaymentStatus } from '../modules/orders/enums/payment-status.enum.js';
import { OrderItem } from './order-item.entity.js';

@Index('idx_orders_user_date', ['userId', 'placedAt'])
@Index('idx_orders_status_date', ['status', 'placedAt'])
@Entity('orders')
export class Order {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: string;

  @Column({ name: 'order_code', type: 'varchar', length: 40, unique: true })
  orderCode: string;

  @Column({ name: 'user_id', type: 'bigint', unsigned: true })
  userId: string;

  // RESTRICT: user có đơn thì không xóa cứng được (nên đổi status INACTIVE/BANNED)
  @ManyToOne('User', { nullable: false })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ type: 'enum', enum: OrderStatus, default: OrderStatus.PENDING })
  status: OrderStatus;

  @Column({
    name: 'payment_method',
    type: 'enum',
    enum: PaymentMethod,
    default: PaymentMethod.COD,
  })
  paymentMethod: PaymentMethod;

  @Column({
    name: 'payment_status',
    type: 'enum',
    enum: PaymentStatus,
    default: PaymentStatus.UNPAID,
  })
  paymentStatus: PaymentStatus;

  @Column({ name: 'recipient_name', type: 'varchar', length: 150 })
  recipientName: string;

  @Column({ name: 'recipient_phone', type: 'varchar', length: 30 })
  recipientPhone: string;

  @Column({ name: 'shipping_address', type: 'text' })
  shippingAddress: string;

  @Column({
    type: 'decimal',
    precision: 12,
    scale: 2,
    transformer: decimalTransformer,
  })
  subtotal: number;

  @Column({
    name: 'discount_amount',
    type: 'decimal',
    precision: 12,
    scale: 2,
    default: 0,
    transformer: decimalTransformer,
  })
  discountAmount: number;

  @Column({
    name: 'shipping_fee',
    type: 'decimal',
    precision: 12,
    scale: 2,
    default: 0,
    transformer: decimalTransformer,
  })
  shippingFee: number;

  @Column({
    name: 'total_amount',
    type: 'decimal',
    precision: 12,
    scale: 2,
    transformer: decimalTransformer,
  })
  totalAmount: number;

  @Column({ name: 'customer_note', type: 'text', nullable: true })
  customerNote: string | null;

  @CreateDateColumn({ name: 'placed_at', type: 'datetime' })
  placedAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime' })
  updatedAt: Date;

  @OneToMany('OrderItem', 'order')
  items: OrderItem[];
}
