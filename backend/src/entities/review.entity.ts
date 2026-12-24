import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type { User } from './user.entity.js';
import type { Product } from './product.entity.js';
import type { OrderItem } from './order-item.entity.js';
import { ReviewStatus } from '../modules/reviews/enums/review-status.enum.js';

@Entity('reviews')
@Check('chk_review_rating', 'rating BETWEEN 1 AND 5')
export class Review {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: string;

  @Column({ name: 'user_id', type: 'bigint' })
  userId: string;

  @ManyToOne('User', { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Index('idx_reviews_product')
  @Column({ name: 'product_id', type: 'bigint' })
  productId: string;

  @ManyToOne('Product', { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'product_id' })
  product: Product;

  // UNIQUE: mỗi món đã mua chỉ được đánh giá một lần
  @Column({ name: 'order_item_id', type: 'bigint', unique: true })
  orderItemId: string;

  @ManyToOne('OrderItem', { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'order_item_id' })
  orderItem: OrderItem;

  @Column({ type: 'smallint' })
  rating: number; // 1 đến 5

  @Column({ type: 'text', default: '' })
  comment: string;

  @Column({
    type: 'enum',
    enum: ReviewStatus,
    default: ReviewStatus.PUBLISHED,
  })
  status: ReviewStatus;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}

// CREATE TABLE reviews (
//   id BIGSERIAL PRIMARY KEY,
//   user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
//   product_id BIGINT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
//   order_item_id BIGINT NOT NULL UNIQUE REFERENCES order_items(id) ON DELETE CASCADE,
//   rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
//   comment TEXT NOT NULL DEFAULT '',
//   status reviews_status_enum NOT NULL DEFAULT 'PUBLISHED',
//   created_at TIMESTAMPTZ NOT NULL DEFAULT now()
// );
// CREATE INDEX idx_reviews_product ON reviews (product_id);
// ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
