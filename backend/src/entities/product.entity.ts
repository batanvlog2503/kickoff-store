import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import type { KitDesign } from './kit-design.entity.js';
import { ProductType } from '../modules/products/enums/product-type.enum.js';
import { ProductStatus } from '../modules/products/enums/product-status.enum.js';

@Index('idx_product_status', ['status'])
@Index('idx_product_featured', ['isFeatured'])
@Entity('products')
export class Product {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: string;

  @Column({
    name: 'kit_design_id',
    type: 'bigint',
    unsigned: true,
    nullable: true,
  })
  kitDesignId: string | null;

  // Không khai onDelete => RESTRICT (khác SQL gốc là SET NULL)
  @ManyToOne('KitDesign', { nullable: true })
  @JoinColumn({ name: 'kit_design_id' })
  kitDesign: KitDesign | null;

  @Column({ type: 'varchar', length: 200 })
  name: string;

  @Column({ type: 'varchar', length: 220, unique: true })
  slug: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({
    name: 'product_type',
    type: 'enum',
    enum: ProductType,
    default: ProductType.JERSEY,
  })
  productType: ProductType;

  @Column({ type: 'enum', enum: ProductStatus, default: ProductStatus.ACTIVE })
  status: ProductStatus;

  // đnáh dấu sản phẩm nổi bật
  @Column({ name: 'is_featured', type: 'boolean', default: false })
  isFeatured: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'datetime' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime' })
  updatedAt: Date;
}

// CREATE TABLE products (
//   id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
//   kit_design_id BIGINT UNSIGNED NULL,
//   name VARCHAR(200) NOT NULL,
//   slug VARCHAR(220) NOT NULL UNIQUE,
//   description TEXT NULL,

//   product_type ENUM('JERSEY', 'CUSTOM_JERSEY', 'ACCESSORY')
//     NOT NULL DEFAULT 'JERSEY',

//   status ENUM('DRAFT', 'ACTIVE', 'INACTIVE', 'ARCHIVED')
//     NOT NULL DEFAULT 'DRAFT',

//   is_featured BOOLEAN NOT NULL DEFAULT FALSE,
//   created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
//   updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
//     ON UPDATE CURRENT_TIMESTAMP,

//   CONSTRAINT fk_product_kit
//     FOREIGN KEY (kit_design_id) REFERENCES kit_designs(id)
//     ON DELETE SET NULL,

//   INDEX idx_product_status (status),
//   INDEX idx_product_featured (is_featured)
// ) ENGINE=InnoDB;
