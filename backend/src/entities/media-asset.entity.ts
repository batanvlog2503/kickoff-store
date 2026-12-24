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
  @PrimaryGeneratedColumn({ type: 'bigint' })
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
    transformer: {
      to: (value: number) => value,
      from: (value: string) => Number(value),
    },
  })
  fileSize: number;

  @Column({ type: 'int', nullable: true })
  width: number | null;

  @Column({ type: 'int', nullable: true })
  height: number | null;

  @Column({
    name: 'uploaded_by',
    type: 'bigint',
    nullable: true,
  })
  uploadedById: string | null;

  @ManyToOne('User', (user: User) => user.uploadedAssets, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'uploaded_by' })
  uploadedBy: User | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}

// CREATE TABLE media_assets (
//   id BIGSERIAL PRIMARY KEY,
//   storage_key VARCHAR(512) NOT NULL UNIQUE,
//   public_url VARCHAR(2048) NULL,
//   original_filename VARCHAR(255) NULL,
//   mime_type VARCHAR(100) NOT NULL,
//   file_size BIGINT NOT NULL,
//   width INT NULL,
//   height INT NULL,
//   uploaded_by BIGINT NULL,
//   created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

//   CONSTRAINT fk_media_uploader
//     FOREIGN KEY (uploaded_by) REFERENCES users(id)
//     ON DELETE SET NULL
// );
