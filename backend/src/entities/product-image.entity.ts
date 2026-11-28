import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { ProductImageType } from '../modules/product-images/enums/product-image-type.enum.js';
import type { Product } from './product.entity.js';
import type { MediaAsset } from './media-asset.entity.js';

@Index('idx_product_images_order', ['productId', 'sortOrder'])
@Entity('product_images')
export class ProductImage {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: string;

  @Column({ name: 'product_id', type: 'bigint', unsigned: true })
  productId: string;

  @ManyToOne('Product', { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'product_id' })
  product: Product;

  @Column({ name: 'media_asset_id', type: 'bigint', unsigned: true })
  mediaAssetId: string;

  // RESTRICT: ảnh đang dùng thì media-assets trả 409
  @ManyToOne('MediaAsset', { nullable: false, eager: true })
  @JoinColumn({ name: 'media_asset_id' })
  mediaAsset: MediaAsset;

  @Column({
    name: 'image_type',
    type: 'enum',
    enum: ProductImageType,
    default: ProductImageType.GALLERY,
  })
  imageType: ProductImageType;

  @Column({ name: 'sort_order', type: 'int', default: 0 })
  sortOrder: number;

  @Column({ name: 'is_primary', type: 'boolean', default: false })
  isPrimary: boolean;
}
// CREATE TABLE product_images (
//   id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
//   product_id BIGINT UNSIGNED NOT NULL,
//   media_asset_id BIGINT UNSIGNED NOT NULL,
//   image_type ENUM('MAIN', 'GALLERY', 'DETAIL', 'PLAYER', 'OTHER')
//     NOT NULL DEFAULT 'GALLERY',
//   sort_order INT NOT NULL DEFAULT 0,
//   is_primary BOOLEAN NOT NULL DEFAULT FALSE,

//   CONSTRAINT fk_pi_product
//     FOREIGN KEY (product_id) REFERENCES products(id)
//     ON DELETE CASCADE,

//   CONSTRAINT fk_pi_asset
//     FOREIGN KEY (media_asset_id) REFERENCES media_assets(id),

//   INDEX idx_product_images_order (product_id, sort_order)
// ) ENGINE=InnoDB;