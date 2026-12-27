import { Expose } from 'class-transformer';
import { UserRole, UserStatus } from '../enums/user.enum.js';

export class UserResponseDto {
  @Expose() id: string;
  @Expose() fullName: string;
  @Expose() email: string;
  @Expose() emailVerified: boolean;
  @Expose() phone: string | null;
  @Expose() role: UserRole;
  @Expose() status: UserStatus;
  @Expose() createdAt: Date;
}
