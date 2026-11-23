import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type { MediaAsset } from './media-asset.entity.js';

@Entity('players')
export class Player {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: string;

  @Column({ name: 'full_name', type: 'varchar', length: 150 })
  fullName: string;

  @Column({ type: 'varchar', length: 180, unique: true })
  slug: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  nationality: string | null;

  // Cột DATE: driver MySQL trả chuỗi 'YYYY-MM-DD', không phải Date
  @Column({ name: 'date_of_birth', type: 'date', nullable: true })
  dateOfBirth: string | null;

  @Column({
    name: 'portrait_asset_id',
    type: 'bigint',
    unsigned: true,
    nullable: true,
  })
  portraitAssetId: string | null;

  @ManyToOne('MediaAsset', {
    nullable: true,
    onDelete: 'SET NULL',
    eager: true,
  })
  @JoinColumn({ name: 'portrait_asset_id' })
  portraitAsset: MediaAsset | null;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'datetime' })
  createdAt: Date;
}

// CREATE TABLE players (
//   id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
//   full_name VARCHAR(150) NOT NULL,
//   slug VARCHAR(180) NOT NULL UNIQUE,
//   nationality VARCHAR(100) NULL,
//   date_of_birth DATE NULL,
//   portrait_asset_id BIGINT UNSIGNED NULL,
//   description TEXT NULL,
//   created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
// ) ENGINE=InnoDB;