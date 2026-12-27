import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { UserRole, UserStatus } from '../modules/users/enums/user.enum.js';
import { UserAddress } from './user-address.entity.js';
import { MediaAsset } from './media-asset.entity.js';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: string;

  @Column({ name: 'full_name', type: 'varchar', length: 150 })
  fullName: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  email: string;

  // null: tài khoản chỉ đăng nhập bằng Google, không có mật khẩu
  @Column({
    name: 'password_hash',
    type: 'varchar',
    length: 255,
    nullable: true,
    select: false,
  })
  passwordHash: string | null;

  // Mã người dùng bên Google. null: chưa từng đăng nhập bằng Google
  @Column({
    name: 'google_id',
    type: 'varchar',
    length: 255,
    nullable: true,
    unique: true,
  })
  googleId: string | null;

  // true: đã bấm link trong thư, hoặc đăng nhập bằng Google. Chưa xác nhận thì chưa đặt hàng được
  @Column({ name: 'email_verified', type: 'boolean', default: false })
  emailVerified: boolean;

  @Column({ type: 'varchar', length: 30, nullable: true })
  phone: string | null;

  @Column({ name: 'avatar_url', type: 'varchar', length: 2048, nullable: true })
  avatarUrl: string | null;

  // enum là danh sách giá trị cho phép trong UserRole
  @Column({ type: 'enum', enum: UserRole, default: UserRole.CUSTOMER })
  role: UserRole;

  @Column({ type: 'enum', enum: UserStatus, default: UserStatus.ACTIVE })
  status: UserStatus;

  @OneToMany('UserAddress', (address: UserAddress) => address.user)
  addresses: UserAddress[];

  //   @OneToMany(() => UserAddress, (address) => address.user)
  //   addresses: UserAddress[];
  @OneToMany('MediaAsset', (asset: MediaAsset) => asset.uploadedBy)
  uploadedAssets: MediaAsset[];
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}

// CREATE TABLE users (
//   id BIGSERIAL PRIMARY KEY,
//   full_name VARCHAR(150) NOT NULL,
//   email VARCHAR(255) NOT NULL UNIQUE,
//   password_hash VARCHAR(255) NULL,
//   google_id VARCHAR(255) NULL UNIQUE,
//   email_verified BOOLEAN NOT NULL DEFAULT FALSE,
//   phone VARCHAR(30) NULL,
//   avatar_url VARCHAR(2048) NULL,
//   role ENUM('CUSTOMER', 'ADMIN') NOT NULL DEFAULT 'CUSTOMER',
//   status ENUM('ACTIVE', 'INACTIVE', 'BANNED')
//     NOT NULL DEFAULT 'ACTIVE',
//   created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
//   updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
// );
