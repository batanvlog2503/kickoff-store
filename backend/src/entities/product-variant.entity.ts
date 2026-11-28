import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { VersionType } from '../modules/product-variants/enums/version-type.enum.js';
import { SleeveType } from '../modules/product-variants/enums/sleeve-type.enum.js';
import { decimalTransformer } from '../common/transformers/decimal.transformer.js';
import type { Product } from './product.entity.js';

// nghĩa là không có 2 dòng nào cùng 5 giá trị cùng 1 lúc
@Unique('uq_variant_combo', [
  'productId',
  'versionType',
  'size',
  'color',
  'sleeveType',
])
@Index('idx_variant_product_size', ['productId', 'size'])
@Index('idx_variant_stock', ['stockQuantity'])
@Entity('product_variants')
export class ProductVariant {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: string;

  @Column({ name: 'product_id', type: 'bigint', unsigned: true })
  productId: string;

  @ManyToOne('Product', { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'product_id' })
  product: Product;
  // MU-FAN-M-RED
  @Column({ type: 'varchar', length: 100, unique: true })
  sku: string;

  @Column({
    name: 'version_type',
    type: 'enum',
    enum: VersionType,
    default: VersionType.FAN,
  })
  versionType: VersionType; // mẫu áo của fan, cầu thủ, retro, custom

  @Column({ type: 'varchar', length: 20 })
  size: string; // M, S, X, XL, XXL

  // '' thay cho NULL để UNIQUE hoạt động
  @Column({ type: 'varchar', length: 50, default: '' })
  color: string; // color

  @Column({
    name: 'sleeve_type',
    type: 'enum',
    enum: SleeveType,
    default: SleeveType.SHORT,
  })
  sleeveType: SleeveType; // Tay ngắn, tay dài, không áp dụng

  @Column({
    type: 'decimal',
    precision: 12,
    scale: 2,
    transformer: decimalTransformer,
  })
  price: number; // giá thật

  @Column({
    name: 'compare_at_price',
    type: 'decimal',
    precision: 12,
    scale: 2,
    nullable: true,
    transformer: decimalTransformer,
  })
  compareAtPrice: number | null; // giá ban đầu

  @Column({ name: 'stock_quantity', type: 'int', unsigned: true, default: 0 })
  stockQuantity: number; // còn

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'datetime' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime' })
  updatedAt: Date;
}

// CREATE TABLE product_variants (
//   id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
//   product_id BIGINT UNSIGNED NOT NULL,
//   sku VARCHAR(100) NOT NULL UNIQUE,

//   version_type ENUM('FAN', 'PLAYER', 'RETRO', 'CUSTOM')
//     NOT NULL DEFAULT 'FAN',

//   size VARCHAR(20) NOT NULL,
//   color VARCHAR(50) NULL,
//   sleeve_type ENUM('SHORT', 'LONG', 'NA')
//     NOT NULL DEFAULT 'SHORT',

//   price DECIMAL(12,2) NOT NULL,
//   compare_at_price DECIMAL(12,2) NULL,
//   stock_quantity INT UNSIGNED NOT NULL DEFAULT 0,
//   is_active BOOLEAN NOT NULL DEFAULT TRUE,

//   created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
//   updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
//     ON UPDATE CURRENT_TIMESTAMP,

//   CONSTRAINT fk_variant_product
//     FOREIGN KEY (product_id) REFERENCES products(id)
//     ON DELETE CASCADE,

//   INDEX idx_variant_product_size (product_id, size),
//   INDEX idx_variant_stock (stock_quantity)
// ) ENGINE=InnoDB;
