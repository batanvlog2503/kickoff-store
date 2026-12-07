import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { decimalTransformer } from '../common/transformers/decimal.transformer.js';
import type { Order } from './order.entity.js';
import type { ProductVariant } from './product-variant.entity.js';

@Index('idx_order_items_order', ['orderId'])
@Entity('order_items')
export class OrderItem {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: string;

  @Column({ name: 'order_id', type: 'bigint', unsigned: true })
  orderId: string;

  @ManyToOne('Order', 'items', { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'order_id' })
  order: Order;

  @Column({
    name: 'product_variant_id',
    type: 'bigint',
    unsigned: true,
    nullable: true,
  })
  productVariantId: string | null;

  // SET NULL: xóa variant thì đơn cũ vẫn giữ snapshot bên dưới
  @ManyToOne('ProductVariant', { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'product_variant_id' })
  productVariant: ProductVariant | null;

  // ---- snapshot ----
  @Column({ name: 'product_name', type: 'varchar', length: 200 })
  productName: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  sku: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  size: string | null;

  @Column({ name: 'version_type', type: 'varchar', length: 30, nullable: true })
  versionType: string | null;

  @Column({ name: 'custom_name', type: 'varchar', length: 20, nullable: true })
  customName: string | null;

  @Column({ name: 'custom_number', type: 'varchar', length: 3, nullable: true })
  customNumber: string | null;

  @Column({
    name: 'unit_price',
    type: 'decimal',
    precision: 12,
    scale: 2,
    transformer: decimalTransformer,
  })
  unitPrice: number;

  @Column({ type: 'int', unsigned: true })
  quantity: number;

  @Column({
    name: 'line_total',
    type: 'decimal',
    precision: 12,
    scale: 2,
    transformer: decimalTransformer,
  })
  lineTotal: number;
}
