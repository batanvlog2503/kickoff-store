import { UserResponseDto } from '../users/dto/user.response.dto.js';
import { UserRole } from '../users/enums/user.enum.js';
import { AuthRequest } from './dto/auth.request.js';
import type { Request } from 'express';
export interface ILoginResponse {
  accessToken: string;
  expiresAt: string;
  tokenType: string;
  csrfToken: string;
}
export interface IJwtPayload {
  role: UserRole;
  sub: string;
  exp: number;
  iat: number;
  sid: string; // sessionId của phiên đó
}

export interface ITokenContext {
  // chứa những thông tin trong quá trình dăng nhạp

  user: UserResponseDto | null;
  accessToken?: string;
  refreshToken?: string;
  csrfToken?: string;
  sessionId?: string;
  session?: ISessionData | null; // thêm mới
  deviceId: string;
  authRequest: AuthRequest;
  role?: UserRole;
  userSessions?: string[] | null | undefined; // thêm mới

  request?: Request; // thêm mới
}

export interface ISessionData {
  userId: string;

  deviceId: string;

  refreshToken: string;
  csrfToken: string;
  createdAt: number;
  lastUsed: number;
  wasUsed: boolean; // đã sử dụng hay chưa
  isRevoked: boolean; // đã thu hồi hay chưa
  expiresAt: number;
}

export interface IForgotPasswordContext {
  email: string;
  ip?: string;
  user?: UserResponseDto;
  resetToken?: string;
  hashedToken?: string;
  expiresAt?: Date;
}

export interface AuthUser {
  id: string;
  role: UserRole;
  sessionId: string;
}

export interface IForgotPasswordContext {
  email: string;
  user?: UserResponseDto;
  resetToken?: string;
  hashedToken?: string;
  expiresAt?: Date;
  ip?: string;
}
