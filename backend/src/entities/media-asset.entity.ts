import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type { User } from './user.entity.js';

@Entity('media_assets')
export class MediaAsset {
  // id file
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: string;

  // storage_key đường dẫn định danh file trong storage, jerseys/mu/home-front.jpg
  @Column({ name: 'storage_key', type: 'varchar', length: 512, unique: true })
  storageKey: string;

  // public_url Url truy cập file /uploads/jerseys/mu/home-front.jpg

  @Column({ name: 'public_url', type: 'varchar', length: 2048, nullable: true })
  publicUrl: string | null;

  // originalFilename Tên file ban đầu :mu-home.jpg
  @Column({
    name: 'original_filename',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  originalFilename: string | null;

  //mime_type loại file image/jpeg
  @Column({ name: 'mime_type', type: 'varchar', length: 100 })
  mimeType: string;

  // file_size dung lượng file byte
  // BIGINT trả về string, transformer đổi sang number
  @Column({
    name: 'file_size',
    type: 'bigint',
    unsigned: true,
    transformer: {
      to: (value: number) => value,
      from: (value: string) => Number(value),
    },
  })
  fileSize: number;

  @Column({ type: 'int', unsigned: true, nullable: true })
  width: number | null;

  @Column({ type: 'int', unsigned: true, nullable: true })
  height: number | null;

  @Column({
    name: 'uploaded_by',
    type: 'bigint',
    unsigned: true,
    nullable: true,
  })
  uploadedById: string | null;

  @ManyToOne('User', (user: User) => user.uploadedAssets, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'uploaded_by' })
  uploadedBy: User | null;

  @CreateDateColumn({ name: 'created_at', type: 'datetime' })
  createdAt: Date;
}

// CREATE TABLE media_assets (
//   id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
//   storage_key VARCHAR(512) NOT NULL UNIQUE,
//   public_url VARCHAR(2048) NULL,
//   original_filename VARCHAR(255) NULL,
//   mime_type VARCHAR(100) NOT NULL,
//   file_size BIGINT UNSIGNED NOT NULL,
//   width INT UNSIGNED NULL,
//   height INT UNSIGNED NULL,
//   uploaded_by BIGINT UNSIGNED NULL,
//   created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

//   CONSTRAINT fk_media_uploader
//     FOREIGN KEY (uploaded_by) REFERENCES users(id)
//     ON DELETE SET NULL
// ) ENGINE=InnoDB;
