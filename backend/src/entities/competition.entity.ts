import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import type { MediaAsset } from './media-asset.entity.js';
import { CompetitionType } from '../modules/competitions/enums/competition-type.enum.js';

@Entity('competitions')
export class Competition {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: string;

  // tên giải đấu
  @Column({ type: 'varchar', length: 150 })
  name: string;
  // slug tạo từ name
  @Column({ type: 'varchar', length: 180, unique: true })
  slug: string;
  // quốc gia có thể null
  @Column({ type: 'varchar', length: 100, nullable: true })
  country: string | null;
  // đá league giải đấu, INTERNATIONAL,  CUP (FA-CUP)
  @Column({
    name: 'competition_type',
    type: 'enum',
    enum: CompetitionType,
    default: CompetitionType.LEAGUE,
  })
  competitionType: CompetitionType;
  // club or NATIONAL

  @Column({
    name: 'logo_asset_id',
    type: 'bigint',
    unsigned: true,
    nullable: true,
  })
  logoAssetId: string | null;

  // Một chiều: MediaAsset không cần biết nó là logo của giải nào
  @ManyToOne('MediaAsset', {
    nullable: true,
    onDelete: 'SET NULL',
    eager: true,
  })
  @JoinColumn({ name: 'logo_asset_id' })
  logoAsset: MediaAsset | null;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'datetime' })
  createdAt: Date;
}

// CREATE TABLE competitions (
//   id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
//   name VARCHAR(150) NOT NULL,
//   slug VARCHAR(180) NOT NULL UNIQUE,
//   country VARCHAR(100) NULL,
//   competition_type ENUM('LEAGUE', 'CUP', 'INTERNATIONAL')
//     NOT NULL DEFAULT 'LEAGUE',
//   logo_asset_id BIGINT UNSIGNED NULL,
//   description TEXT NULL,
//   is_active BOOLEAN NOT NULL DEFAULT TRUE,
// team_type ENUM('CLUB', 'NATIONAL')   NOT NULL DEFAULT 'CLUB'
//   created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
// ) ENGINE=InnoDB;

// {
//   "name": "Manchester United",
//   "shortName": "Man Utd",
//   "slug": "manchester-united",
//   "country": "England",
//   "teamType": "CLUB",
//   "logoAssetId": "10",
//   "description": "Câu lạc bộ bóng đá Manchester United."
// }
// {
//   "name": "Argentina",
//   "shortName": "ARG",
//   "slug": "argentina",
//   "country": "Argentina",
//   "teamType": "NATIONAL",
//   "logoAssetId": "11",
//   "description": "Đội tuyển bóng đá quốc gia Argentina."
// }

// {
//   "name": "Portugal",
//   "shortName": "POR",
//   "slug": "portugal",
//   "country": "Portugal",
//   "teamType": "NATIONAL",
//   "logoAssetId": null,
//   "description": "Đội tuyển bóng đá quốc gia Bồ Đào Nha."
// }

// {
//   "name": "Real Madrid",
//   "shortName": "Real Madrid",
//   "slug": "real-madrid",
//   "country": "Spain",
//   "teamType": "CLUB",
//   "logoAssetId": null,
//   "description": "Câu lạc bộ bóng đá Real Madrid."
// }
