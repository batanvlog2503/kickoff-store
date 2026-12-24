import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { decimalTransformer } from '../common/transformers/decimal.transformer.js';
import { DiscountType } from '../modules/coupons/enums/discount-type.enum.js';

@Entity('coupons')
@Check('chk_coupon_value', 'discount_value > 0')
@Check('chk_coupon_used', 'used_count >= 0')
export class Coupon {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: string;

  // Luôn lưu chữ HOA để khách gõ "sale10" hay "SALE10" đều được
  @Column({ type: 'varchar', length: 30, unique: true })
  code: string;

  @Column({ name: 'discount_type', type: 'enum', enum: DiscountType })
  discountType: DiscountType;

  // PERCENT: 10 là 10%. FIXED: 50000 là 50.000đ
  @Column({
    name: 'discount_value',
    type: 'decimal',
    precision: 12,
    scale: 2,
    transformer: decimalTransformer,
  })
  discountValue: number;

  // Tiền hàng phải từ mức này mới được dùng mã
  @Column({
    name: 'min_subtotal',
    type: 'decimal',
    precision: 12,
    scale: 2,
    default: 0,
    transformer: decimalTransformer,
  })
  minSubtotal: number;

  // Tổng số lần được dùng, NULL là không giới hạn
  @Column({ name: 'usage_limit', type: 'int', nullable: true })
  usageLimit: number | null;

  @Column({ name: 'used_count', type: 'int', default: 0 })
  usedCount: number;

  // NULL là không hết hạn
  @Column({ name: 'expires_at', type: 'timestamptz', nullable: true })
  expiresAt: Date | null;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}

// CREATE TABLE coupons (
//   id BIGSERIAL PRIMARY KEY,
//   code VARCHAR(30) NOT NULL UNIQUE,
//   discount_type coupons_discount_type_enum NOT NULL,
//   discount_value DECIMAL(12,2) NOT NULL CHECK (discount_value > 0),
//   min_subtotal DECIMAL(12,2) NOT NULL DEFAULT 0,
//   usage_limit INT NULL,
//   used_count INT NOT NULL DEFAULT 0 CHECK (used_count >= 0),
//   expires_at TIMESTAMPTZ NULL,
//   is_active BOOLEAN NOT NULL DEFAULT true,
//   created_at TIMESTAMPTZ NOT NULL DEFAULT now()
// );
// ALTER TABLE coupons ENABLE ROW LEVEL SECURITY;
