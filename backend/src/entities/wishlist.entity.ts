import {
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';
import type { User } from './user.entity.js';
import type { Product } from './product.entity.js';

// Bảng nối nhiều-nhiều giữa user và product.
// Khóa chính ghép (userId, productId) nên một user không thể thích cùng một sản phẩm hai lần.
@Entity('wishlists')
export class Wishlist {
  @PrimaryColumn({ name: 'user_id', type: 'bigint', unsigned: true })
  userId: string;

  // Xóa user thì xóa luôn danh sách yêu thích của họ
  @ManyToOne('User', { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @PrimaryColumn({ name: 'product_id', type: 'bigint', unsigned: true })
  productId: string;

  // Xóa sản phẩm thì các lượt thích sản phẩm đó cũng mất theo
  @ManyToOne('Product', { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'product_id' })
  product: Product;

  @CreateDateColumn({ name: 'created_at', type: 'datetime' })
  createdAt: Date;
}

// CREATE TABLE wishlists (
//   user_id BIGINT UNSIGNED NOT NULL,
//   product_id BIGINT UNSIGNED NOT NULL,
//   created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
//
//   PRIMARY KEY (user_id, product_id),
//
//   CONSTRAINT fk_wishlist_user
//     FOREIGN KEY (user_id) REFERENCES users(id)
//     ON DELETE CASCADE,
//
//   CONSTRAINT fk_wishlist_product
//     FOREIGN KEY (product_id) REFERENCES products(id)
//     ON DELETE CASCADE
// ) ENGINE=InnoDB;
