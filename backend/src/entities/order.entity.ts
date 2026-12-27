import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  Unique,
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
// Một khách không thể có hai đơn cùng idempotency key.
// Nhiều dòng NULL vẫn được, vì PostgreSQL coi các NULL là khác nhau
@Unique('uq_orders_user_idempotency', ['userId', 'idempotencyKey'])
@Entity('orders')
export class Order {
  // Khóa chính tự tăng (bigint nên kiểu string)
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: string;

  // Mã đơn hiển thị cho khách và dùng làm nội dung chuyển khoản, duy nhất
  @Column({ name: 'order_code', type: 'varchar', length: 40, unique: true })
  orderCode: string;

  // Người đặt đơn
  @Column({ name: 'user_id', type: 'bigint' })
  userId: string;

  // RESTRICT: user có đơn thì không xóa cứng được (nên đổi status INACTIVE/BANNED)
  @ManyToOne('User', { nullable: false })
  @JoinColumn({ name: 'user_id' })
  user: User;

  // Trạng thái xử lý đơn: PENDING -> CONFIRMED -> PROCESSING -> SHIPPED -> DELIVERED
  // (hoặc CANCELLED / RETURNED). Không được nhảy cóc bước
  @Column({ type: 'enum', enum: OrderStatus, default: OrderStatus.PENDING })
  status: OrderStatus;

  // Hình thức thanh toán: COD (trả khi nhận), BANK_TRANSFER (chuyển khoản),
  @Column({
    name: 'payment_method',
    type: 'enum',
    enum: PaymentMethod,
    default: PaymentMethod.COD,
  })
  paymentMethod: PaymentMethod;

  // Trạng thái tiền: UNPAID (chưa trả), PENDING (chờ chuyển khoản), PAID, REFUNDED (đã hoàn)
  // COD tự thành PAID khi đơn DELIVERED; chuyển khoản chỉ PAID sau khi xác minh webhook
  @Column({
    name: 'payment_status',
    type: 'enum',
    enum: PaymentStatus,
    default: PaymentStatus.UNPAID,
  })
  paymentStatus: PaymentStatus;

  // ---- snapshot thông tin giao hàng: copy từ user_addresses lúc đặt,
  // khách sửa/xóa địa chỉ sau đó cũng không làm đổi đơn cũ ----
  // Tên người nhận
  @Column({ name: 'recipient_name', type: 'varchar', length: 150 })
  recipientName: string;

  // SĐT người nhận
  @Column({ name: 'recipient_phone', type: 'varchar', length: 30 })
  recipientPhone: string;

  // Địa chỉ giao hàng đầy đủ, gộp thành một chuỗi
  @Column({ name: 'shipping_address', type: 'text' })
  shippingAddress: string;

  // ---- tiền (DECIMAL 12,2, dùng transformer vì PostgreSQL trả DECIMAL dạng string) ----
  // Tổng tiền hàng = tổng line_total của các order_items, chưa gồm ship/giảm giá
  @Column({
    type: 'decimal',
    precision: 12,
    scale: 2,
    transformer: decimalTransformer,
  })
  subtotal: number; // tổng chưa giảm gias

  // Số tiền được giảm (mã giảm giá...), mặc định 0
  @Column({
    name: 'discount_amount',
    type: 'decimal',
    precision: 12,
    scale: 2,
    default: 0,
    transformer: decimalTransformer,
  })
  discountAmount: number;

  // Mã giảm giá đã dùng, NULL là không dùng
  @Column({ name: 'coupon_code', type: 'varchar', length: 30, nullable: true })
  couponCode: string | null;

  // Phí vận chuyển: 30000 nếu subtotal < 1.000.000, từ 1.000.000 trở lên thì 0
  @Column({
    name: 'shipping_fee',
    type: 'decimal',
    precision: 12,
    scale: 2,
    default: 0,
    transformer: decimalTransformer,
  })
  shippingFee: number;

  // Số tiền khách phải trả = subtotal - discountAmount + shippingFee
  @Column({
    name: 'total_amount',
    type: 'decimal',
    precision: 12,
    scale: 2,
    transformer: decimalTransformer,
  })
  totalAmount: number;

  // Ghi chú của khách khi đặt (có thể không có)
  @Column({ name: 'customer_note', type: 'text', nullable: true })
  customerNote: string | null; // note của khách hàng

  // Mã của lần bấm đặt hàng, frontend tạo. Gửi lại cùng mã thì nhận lại đơn cũ.
  // NULL là nơi gọi API không gửi mã
  @Column({
    name: 'idempotency_key',
    type: 'varchar',
    length: 64,
    nullable: true,
  })
  idempotencyKey: string | null;

  // Thời điểm đặt đơn, tự điền khi tạo
  @CreateDateColumn({ name: 'placed_at', type: 'timestamptz' })
  placedAt: Date;

  // Lần cập nhật gần nhất, tự đổi mỗi khi sửa đơn
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  // Các dòng sản phẩm của đơn (không phải cột trong bảng orders, chỉ là quan hệ)
  @OneToMany('OrderItem', 'order')
  items: OrderItem[];
}
