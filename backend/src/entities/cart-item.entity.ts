import {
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

@Unique('uq_cart_variant_custom', [
  'cartId',
  'productVariantId',
  'customName',
  'customNumber',
])
@Entity('cart_items')
export class CartItem {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: string;

  @Column({ name: 'cart_id', type: 'bigint', unsigned: true })
  cartId: string;

  @ManyToOne('Cart', 'items', { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'cart_id' })
  cart: Cart;

  @Column({ name: 'product_variant_id', type: 'bigint', unsigned: true })
  productVariantId: string;

  // RESTRICT: variant đang nằm trong giỏ thì không xóa cứng được (nên INACTIVE/ARCHIVED)
  @ManyToOne('ProductVariant', { nullable: false })
  @JoinColumn({ name: 'product_variant_id' })
  productVariant: ProductVariant;

  @Column({ type: 'int', unsigned: true, default: 1 })
  quantity: number;

  // Dùng '' thay NULL vì hai cột này nằm trong UNIQUE key (MySQL coi NULL là khác nhau)
  @Column({ name: 'custom_name', type: 'varchar', length: 20, default: '' })
  customName: string;

  // Tên áo cùng với số
  @Column({ name: 'custom_number', type: 'varchar', length: 3, default: '' })
  customNumber: string;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime' })
  updatedAt: Date;
}

// CREATE TABLE cart_items (
//   id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
//   cart_id BIGINT UNSIGNED NOT NULL,
//   product_variant_id BIGINT UNSIGNED NOT NULL,
//   quantity INT UNSIGNED NOT NULL DEFAULT 1,
//   custom_name VARCHAR(20) NOT NULL DEFAULT '',
//   custom_number VARCHAR(3) NOT NULL DEFAULT '',
//   updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
//     ON UPDATE CURRENT_TIMESTAMP,

//   CONSTRAINT fk_cart_item_cart
//     FOREIGN KEY (cart_id) REFERENCES carts(id)
//     ON DELETE CASCADE,

//   CONSTRAINT fk_cart_item_variant
//     FOREIGN KEY (product_variant_id) REFERENCES product_variants(id),

//   UNIQUE KEY uq_cart_variant_custom (
//     cart_id, product_variant_id, custom_name, custom_number
//   )
// ) ENGINE=InnoDB;
