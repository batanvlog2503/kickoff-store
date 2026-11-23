import {
  Column, CreateDateColumn, Entity, Index, JoinColumn,
  ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn,
} from 'typeorm';

import type { MediaAsset } from './media-asset.entity.js';
import type { Player } from './player.entity.js';
import { PlayerImageType } from '../modules/player-images/enums/player-image-type.enum.js';

@Index('idx_player_images_order', ['playerId', 'sortOrder'])
@Entity('player_images')
export class PlayerImage {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: string;

  @Column({ name: 'player_id', type: 'bigint', unsigned: true })
  playerId: string;

  @ManyToOne('Player', { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'player_id' })
  player: Player;

  @Column({ name: 'media_asset_id', type: 'bigint', unsigned: true })
  mediaAssetId: string;

  // Không có onDelete => RESTRICT: ảnh đang dùng thì media-assets trả 409
  @ManyToOne('MediaAsset', { nullable: false, eager: true })
  @JoinColumn({ name: 'media_asset_id' })
  mediaAsset: MediaAsset;

  @Column({
    name: 'image_type',
    type: 'enum',
    enum: PlayerImageType,
    default: PlayerImageType.PORTRAIT,
  })
  imageType: PlayerImageType;

  @Column({ name: 'is_primary', type: 'boolean', default: false })
  isPrimary: boolean; // true là ảnh chính đại diện

  @Column({ name: 'sort_order', type: 'int', default: 0 })
  sortOrder: number;

  @CreateDateColumn({ name: 'created_at', type: 'datetime' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime' })
  updatedAt: Date;
}

// // có thêm player images
// 1. Cấu trúc bảng player_images
// Field	Type	Ràng buộc	Ý nghĩa
// id	BIGINT	PK, AUTO_INCREMENT	ID bản ghi ảnh
// player_id	BIGINT	FK → players.id, NOT NULL	Cầu thủ sở hữu ảnh
// media_asset_id	BIGINT	FK → media_assets.id, NOT NULL	File ảnh được sử dụng
// image_type	ENUM	NOT NULL	Loại ảnh cầu thủ
// is_primary	BOOLEAN	DEFAULT FALSE	Có phải ảnh đại diện chính không
// sort_order	INT	DEFAULT 0	Thứ tự hiển thị các ảnh của cầu thủ
// created_at	DATETIME	NOT NULL	Thời điểm tạo
// updated_at	DATETIME	NOT NULL	Thời điểm cập nhật