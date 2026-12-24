import {
  Check,
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import type { Cart } from './cart.entity.js';
import type { ProductVariant } from './product-variant.entity.js';

@Unique('uq_cart_variant_design', [
  'cartId',
  'productVariantId',
  'customName',
  'customNumber',
  'customDesignId',
])
@Check('chk_cart_item_quantity', 'quantity > 0')
@Entity('cart_items')
export class CartItem {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: string;

  @Column({ name: 'cart_id', type: 'bigint' })
  cartId: string;

  @ManyToOne('Cart', 'items', { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'cart_id' })
  cart: Cart;

  @Column({ name: 'product_variant_id', type: 'bigint' })
  productVariantId: string;

  // RESTRICT: variant đang nằm trong giỏ thì không xóa cứng được (nên INACTIVE/ARCHIVED)
  @ManyToOne('ProductVariant', { nullable: false })
  @JoinColumn({ name: 'product_variant_id' })
  productVariant: ProductVariant;

  @Column({ type: 'int', default: 1 })
  quantity: number;

  // Dùng '' thay NULL vì hai cột này nằm trong UNIQUE key (PostgreSQL coi NULL là khác nhau)
  @Column({ name: 'custom_name', type: 'varchar', length: 20, default: '' })
  customName: string;

  // Tên áo cùng với số
  @Column({ name: 'custom_number', type: 'varchar', length: 3, default: '' })
  customNumber: string;

  // Thiết kế riêng của khách, '0' là áo thường. Không dùng NULL vì cột này cũng nằm
  // trong UNIQUE key, nên không khai báo khóa ngoại được (không có thiết kế số 0)
  @Column({ name: 'custom_design_id', type: 'bigint', default: '0' })
  customDesignId: string;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}

// CREATE TABLE cart_items (
//   id BIGSERIAL PRIMARY KEY,
//   cart_id BIGINT NOT NULL,
//   product_variant_id BIGINT NOT NULL,
//   quantity INT NOT NULL DEFAULT 1,
//   custom_name VARCHAR(20) NOT NULL DEFAULT '',
//   custom_number VARCHAR(3) NOT NULL DEFAULT '',
//   custom_design_id BIGINT NOT NULL DEFAULT 0,
//   updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

//   CONSTRAINT fk_cart_item_cart
//     FOREIGN KEY (cart_id) REFERENCES carts(id)
//     ON DELETE CASCADE,

//   CONSTRAINT fk_cart_item_variant
//     FOREIGN KEY (product_variant_id) REFERENCES product_variants(id),

//   CONSTRAINT uq_cart_variant_design UNIQUE (
//     cart_id, product_variant_id, custom_name, custom_number, custom_design_id
//   )
// );
