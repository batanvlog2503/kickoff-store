import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import type { MediaAsset } from './media-asset.entity.js';
import { TeamType } from '../modules/teams/enums/team-type.enum.js';

@Entity('teams')
export class Team {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: string;
  // tên đội
  @Column({ type: 'varchar', length: 150 })
  name: string;

  @Column({ type: 'varchar', length: 180, unique: true })
  slug: string;

  // thể loại team club or national
  @Column({ name: 'team_type', type: 'enum', enum: TeamType })
  teamType: TeamType;
  // quốc gia
  @Column({ type: 'varchar', length: 100, nullable: true })
  country: string | null;
  // thành phố
  @Column({ type: 'varchar', length: 100, nullable: true })
  city: string | null;

  // năm thành lập
  @Column({
    name: 'founded_year',
    type: 'smallint',
    unsigned: true,
    nullable: true,
  })
  foundedYear: number | null;

  @Column({
    name: 'logo_asset_id',
    type: 'bigint',
    unsigned: true,
    nullable: true,
  })
  logoAssetId: string | null;

  @ManyToOne('MediaAsset', {
    nullable: true,
    onDelete: 'SET NULL',
    eager: true,
  })
  @JoinColumn({ name: 'logo_asset_id' })
  logoAsset: MediaAsset | null;

  @Column({
    name: 'banner_asset_id',
    type: 'bigint',
    unsigned: true,
    nullable: true,
  })
  bannerAssetId: string | null;

  @ManyToOne('MediaAsset', {
    nullable: true,
    onDelete: 'SET NULL',
    eager: true,
  })
  @JoinColumn({ name: 'banner_asset_id' })
  bannerAsset: MediaAsset | null;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'datetime' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime' })
  updatedAt: Date;
}

// CREATE TABLE teams (
//   id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
//   name VARCHAR(150) NOT NULL,
//   slug VARCHAR(180) NOT NULL UNIQUE,
//   team_type ENUM('CLUB', 'NATIONAL') NOT NULL,
//   country VARCHAR(100) NULL,
//   city VARCHAR(100) NULL,
//   founded_year SMALLINT UNSIGNED NULL,
//   logo_asset_id BIGINT UNSIGNED NULL,
//   banner_asset_id BIGINT UNSIGNED NULL,
//   description TEXT NULL,
//   is_active BOOLEAN NOT NULL DEFAULT TRUE,
//   created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
//   updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
//     ON UPDATE CURRENT_TIMESTAMP
// ) ENGINE=InnoDB;
