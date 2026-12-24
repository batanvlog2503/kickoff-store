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
import type { User } from './user.entity.js';
import { DesignPattern } from '../modules/custom-designs/enums/design-pattern.enum.js';

// Áo khách tự thiết kế. Không lưu ảnh: chỉ cần màu và họa tiết là vẽ lại được
@Entity('custom_designs')
export class CustomDesign {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: string;

  @Index('idx_custom_designs_user')
  @Column({ name: 'user_id', type: 'bigint' })
  userId: string;

  @ManyToOne('User', { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'design_name', type: 'varchar', length: 150 })
  designName: string;

  @Column({ type: 'enum', enum: DesignPattern, default: DesignPattern.PLAIN })
  pattern: DesignPattern;

  // Màu dạng #rrggbb
  @Column({ name: 'body_color', type: 'varchar', length: 7 })
  bodyColor: string;

  // Màu họa tiết, cổ áo và viền tay
  @Column({ name: 'accent_color', type: 'varchar', length: 7 })
  accentColor: string;

  @Column({ name: 'sleeve_color', type: 'varchar', length: 7 })
  sleeveColor: string;

  // '' là không in
  @Column({ name: 'custom_name', type: 'varchar', length: 20, default: '' })
  customName: string;

  @Column({ name: 'custom_number', type: 'varchar', length: 3, default: '' })
  customNumber: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}

// CREATE TABLE custom_designs (
//   id BIGSERIAL PRIMARY KEY,
//   user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
//   design_name VARCHAR(150) NOT NULL,
//   pattern custom_designs_pattern_enum NOT NULL DEFAULT 'PLAIN',
//   body_color VARCHAR(7) NOT NULL,
//   accent_color VARCHAR(7) NOT NULL,
//   sleeve_color VARCHAR(7) NOT NULL,
//   custom_name VARCHAR(20) NOT NULL DEFAULT '',
//   custom_number VARCHAR(3) NOT NULL DEFAULT '',
//   created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
//   updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
// );
// CREATE INDEX idx_custom_designs_user ON custom_designs (user_id);
// ALTER TABLE custom_designs ENABLE ROW LEVEL SECURITY;
