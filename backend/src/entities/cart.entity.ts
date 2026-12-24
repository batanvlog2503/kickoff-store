import {
  Column,
  Entity,
  JoinColumn,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import type { User } from './user.entity.js';
import type { CartItem } from './cart-item.entity.js';

@Entity('carts')
export class Cart {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: string;

  @Column({ name: 'user_id', type: 'bigint' })
  userId: string;

  // OneToOne tự sinh UNIQUE cho user_id; xóa user thì xóa giỏ
  @OneToOne('User', { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @OneToMany('CartItem', 'cart')
  // 1 cart có nhiều cartItems
  items: CartItem[];

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}

// CREATE TABLE carts (
//   id BIGSERIAL PRIMARY KEY,
//   user_id BIGINT NOT NULL UNIQUE,
//   updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

//   CONSTRAINT fk_cart_user
//     FOREIGN KEY (user_id) REFERENCES users(id)
//     ON DELETE CASCADE
// );
