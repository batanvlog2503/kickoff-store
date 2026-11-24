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
import { KitType } from '../modules/kit-designs/enums/kit-type.enum.js';
import { KitDesignType } from '../modules/kit-designs/enums/kit-design-type.enum.js';
import type { Team } from './team.entity.js';
import type { Season } from './season.entity.js';
import type { Competition } from './competition.entity.js';

// dùng để quản lý các mẫu thiết kế áo đấu của một đội bóng theo từng mùa giải, giải đấu và loại áo.
// Đảm bảo dữ liệu không bị trùng lặp theo một hoặc nhiều cột.
@Unique('uq_kit_team_season_type', [
  'teamId',
  'seasonId',
  'kitType',
  'designType',
])
// Giúp database tìm kiếm dữ liệu nhanh hơn.
@Index('idx_kit_team_season', ['teamId', 'seasonId'])
@Index('idx_kit_type', ['kitType'])
@Index('idx_kit_published', ['isPublished'])
@Entity('kit_designs')
export class KitDesign {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: string;

  @Column({ name: 'team_id', type: 'bigint', unsigned: true })
  teamId: string;

  // Không có onDelete => RESTRICT: đội đã có mẫu áo thì không xóa được
  @ManyToOne('Team', { nullable: false, eager: true })
  @JoinColumn({ name: 'team_id' })
  team: Team;

  // mùa bao nhiêu
  @Column({ name: 'season_id', type: 'bigint', unsigned: true, nullable: true })
  seasonId: string | null;

  // RESTRICT (khác SQL gốc là SET NULL): không được mất mùa giải âm thầm
  @ManyToOne('Season', { nullable: true, eager: true })
  @JoinColumn({ name: 'season_id' })
  season: Season | null;

  // giải đấu nào
  @Column({
    name: 'competition_id',
    type: 'bigint',
    unsigned: true,
    nullable: true,
  })
  competitionId: string | null;

  @ManyToOne('Competition', {
    nullable: true,
    onDelete: 'SET NULL',
    eager: true,
  })
  @JoinColumn({ name: 'competition_id' })
  competition: Competition | null;
  // tên mẫu áo
  @Column({ type: 'varchar', length: 200 })
  name: string;
  // slug
  @Column({ type: 'varchar', length: 220, unique: true })
  slug: string;
  // loại mẫu áo
  @Column({
    name: 'kit_type',
    type: 'enum',
    enum: KitType,
    default: KitType.HOME,
  })
  kitType: KitType;
  // loại thiết kế
  @Column({
    name: 'design_type',
    type: 'enum',
    enum: KitDesignType,
    default: KitDesignType.OFFICIAL,
  })
  designType: KitDesignType;

  // thương hiệu sản xuất Adidas, Nike, Puma
  @Column({ type: 'varchar', length: 100, nullable: true })
  manufacturer: string | null;

  // năm phát hành
  @Column({
    name: 'release_year',
    type: 'smallint',
    unsigned: true,
    nullable: true,
  })
  releaseYear: number | null;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  //   được công khai chưa?
  @Column({ name: 'is_published', type: 'boolean', default: false })
  isPublished: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'datetime' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime' })
  updatedAt: Date;
}

// -- =====================================================
// -- 4. KIT DESIGNS: MẪU ÁO
// -- =====================================================

// CREATE TABLE kit_designs (
//   id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
//   team_id BIGINT UNSIGNED NOT NULL,
//   season_id BIGINT UNSIGNED NULL,
//   competition_id BIGINT UNSIGNED NULL,
//   name VARCHAR(200) NOT NULL,
//   slug VARCHAR(220) NOT NULL UNIQUE,

//   kit_type ENUM('HOME', 'AWAY', 'THIRD', 'GOALKEEPER', 'SPECIAL')
//     NOT NULL DEFAULT 'HOME',

//   design_type ENUM('OFFICIAL', 'RETRO', 'CUSTOM', 'REPLICA')
//     NOT NULL DEFAULT 'OFFICIAL',

//   manufacturer VARCHAR(100) NULL,
//   release_year SMALLINT UNSIGNED NULL,
//   description TEXT NULL,

//   is_published BOOLEAN NOT NULL DEFAULT FALSE,

//   created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
//   updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
//     ON UPDATE CURRENT_TIMESTAMP,

//   CONSTRAINT fk_kit_team
//     FOREIGN KEY (team_id) REFERENCES teams(id),

//   CONSTRAINT fk_kit_season
//     FOREIGN KEY (season_id) REFERENCES seasons(id)
//     ON DELETE SET NULL,

//   CONSTRAINT fk_kit_competition
//     FOREIGN KEY (competition_id) REFERENCES competitions(id)
//     ON DELETE SET NULL,

//   INDEX idx_kit_team_season (team_id, season_id),
//   INDEX idx_kit_type (kit_type),
//   INDEX idx_kit_published (is_published)
// ) ENGINE=InnoDB;
