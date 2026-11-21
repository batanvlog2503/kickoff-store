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
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: string;

  @Column({ name: 'full_name', type: 'varchar', length: 150 })
  fullName: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  email: string;

  @Column({
    name: 'password_hash',
    type: 'varchar',
    length: 255,
    select: false,
  })
  passwordHash: string;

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
  @CreateDateColumn({ name: 'created_at', type: 'datetime' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime' })
  updatedAt: Date;
}

// CREATE TABLE users (
//   id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
//   full_name VARCHAR(150) NOT NULL,
//   email VARCHAR(255) NOT NULL UNIQUE,
//   password_hash VARCHAR(255) NOT NULL,
//   phone VARCHAR(30) NULL,
//   avatar_url VARCHAR(2048) NULL,
//   role ENUM('CUSTOMER', 'ADMIN') NOT NULL DEFAULT 'CUSTOMER',
//   status ENUM('ACTIVE', 'INACTIVE', 'BANNED')
//     NOT NULL DEFAULT 'ACTIVE',
//   created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
//   updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
//     ON UPDATE CURRENT_TIMESTAMP
// ) ENGINE=InnoDB;
