import {
  BadRequestException,
  Body,
  ForbiddenException,
  HttpCode,
  HttpStatus,
  Inject,
  Injectable,
  Logger,
  Post,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from '../../entities/user.entity.js';
import { Repository } from 'typeorm';
import { UsersService } from '../users/users.service.js';
import { ValidationPipe } from '../../pipes/validation.pipe.js';

import {
  IJwtPayload,
  ILoginResponse,
  ISessionData,
  ITokenContext,
} from './auth.interface.js';

import * as bcrypt from 'bcrypt';
import { plainToInstance } from 'class-transformer';
import { UserResponseDto } from '../users/dto/user.response.dto.js';
import { UserStatus } from '../users/enums/user.enum.js';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import e, { Response } from 'express';
import type { Request } from 'express';
import { JwtService } from '@nestjs/jwt';
import { randomBytes } from 'crypto';
import { AuthRequest } from './dto/auth.request.js';

const MAX_SESSION_PER_USER = 5;

const REFRESH_TOKEN_COOKIE_NAME = 'kickoff_refresh_token';
const PASSWORD_RESET_MAX_ATTEMPTS = 3; // số lần đăng nhập tối đa trong 1 khoảng REFRESH_TOKEN_TIME_TO_LIVE
const PASSWORD_RESET_WINDOW = 60 * 60;
const PASSWORD_RESET_LOCKOUT = 24 * 60 * 60; //ms khóa trong 24h
const REFRESH_TOKEN_TIME_TO_LIVE = 30 * 24 * 60 * 60; // thời gian số 1 tháng trong refresh

// giây
const REFRESH_TOKEN_TTL_MS = REFRESH_TOKEN_TIME_TO_LIVE * 1000; // cache-manager v5+ dùng ms
@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) {}

  async authenticate(
    authRequest: AuthRequest,
    request: Request,
    response: Response,
  ): Promise<ILoginResponse> {
    // chủ yếu vẫn là request là input ban đầu , context thường là object  tạo ra trong quá trnhf thu gom thông tin trong xác thực
    // 0. Tạo Context (request) =>  context
    // 1. Validate dư liệu (context)
    // 2. Xóa phiên của thiết bị
    // 3. Tạo AccessToken
    // 4. Tạo RefreshToken
    // 5. Tạo csrfToken
    // 6. Khoi tạo lại phiên đăng nhập
    // 7. Trả kết quả

    return await this.createAuthContext(authRequest, request)
      .then((context) => this.validateUser(context))
      .then((context) => this.revokeExistingDeviceSession(context))
      .then((context) => this.generateAccessToken(context))
      .then((context) => this.generateRefreshToken(context))
      .then((context) => this.generateCsrfToken(context))
      .then((context) => this.saveSession(context))
      .then((context) => this.authResponse(context, response));
  }

  //B1 tạo context
  private createAuthContext(
    authRequest: AuthRequest,
    request: Request,
  ): Promise<ITokenContext> {
    return Promise.resolve({
      authRequest,
      user: null,
      deviceId: this.generateDeviceId(request),
      sessionId: randomBytes(16).toString('hex'),
      request,
    });
  }

  private generateDeviceId(request: Request): string {
    // tạo id đại diện cho thiết bị
    const userAgent = request.headers['user-agent'] || 'unknown';

    // chrome window + 192.168.1.10 sau đó base 64
    console.log('user agent: ', userAgent);

    const ip = request.ip || 'unknown';
    console.log('ip: ', ip);
    return Buffer.from(`${userAgent}:${ip}`).toString('base64');
  }

  // B2 : Validate dữ liệu email và password
  async validateUser(context: ITokenContext): Promise<ITokenContext> {
    const { email, password } = context.authRequest;

    const user = await this.usersService.findByEmail(email);

    if (!user) {
      throw new UnauthorizedException('Email hoặc mật khẩu không chính xác');
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);

    if (!isPasswordValid) {
      throw new UnauthorizedException('Email hoặc Mật khẩu không chính xác');
    }

    if (user.status !== UserStatus.ACTIVE) {
      throw new ForbiddenException('Tài khoản đã bị khóa hoặc chưa kích hoạt');
    }
    const savedUser = plainToInstance(UserResponseDto, user, {
      excludeExtraneousValues: true,
    });

    context.user = savedUser;

    context.role = user.role;

    return context;
  }

  // B3 thu hồi phiên
  private async revokeExistingDeviceSession(
    context: ITokenContext,
  ): Promise<ITokenContext> {
    const { user, deviceId } = context;

    if (!user || !deviceId) {
      return context; // do đăng nhập lần đầu
    }

    try {
      // userSessions là mảng các sessionId của user này, nếu có thì sẽ duyệt
      // qua từng sessionId để kiểm tra xem có session nào trùng với deviceId hiện tại
      // không. Nếu có , sẽ đánh dấu session đó là bị thu hôi (isRevoked = true)
      // và cập nhật lại danh sách session của user trong cache
      const userSessions: string[] =
        (await this.cacheManager.get(
          `user:${user.id}:sessions:${context.role}`,
        )) || [];

      let updateSessions = [...userSessions];

      for (let i = 0; i < updateSessions.length; i++) {
        const sessionId = userSessions[i];

        const session: ISessionData | null | undefined =
          await this.cacheManager.get(`session:${sessionId}:${context.role}`);
        // trả về thông tin ISessionData
        i;
        if (session && session.deviceId === deviceId) {
          //kiếm tra xem session có đúng thiết bị đăng nhập không

          session.isRevoked = true;
          // biến cái session.isRevoked thành true để đánh dấu
          // đã thu hồi session này
          await this.cacheManager.set(
            `session:${sessionId}:${context.role}`,
            session,
            REFRESH_TOKEN_TTL_MS,
          );
          // lưu vào trong redis

          updateSessions = updateSessions.filter((id) => id !== sessionId);
          // loại bỏ cái id session vừa rồi

          this.logger.log(
            `Đã vô hiệu hóa phiên ${sessionId} trên thiết bị ${deviceId}`,
          );
        }

        // kiểm trâ danh sách session có thật sự thay đổi không
      }
      if (updateSessions.length !== userSessions.length) {
        await this.cacheManager.set(
          `user:${user.id}:sessions:${context.role}`,
          updateSessions,
        );
      }
      return context;
    } catch (error) {
      this.logger.error(`Lỗi khi thu hồi phiên thiết bị ${deviceId}`, error);
      return context;
    }
  }

  //B4: tạo accessToken
  private async generateAccessToken(
    context: ITokenContext,
  ): Promise<ITokenContext> {
    // generate AccessToken

    if (!context.user) {
      throw new Error('Không có thông tin User trong Context');
    }

    const payload = {
      sub: context.user.id.toString(),
      role: context.role,
      sid: context.sessionId,
    }; // tạo từ userId  và role

    const accessToken = await this.jwtService.signAsync(payload);

    context.accessToken = accessToken;

    return context;
  }

  // tạo accessToken -> refreshTOken
  private async generateRefreshToken(
    context: ITokenContext,
  ): Promise<ITokenContext> {
    context.refreshToken = randomBytes(32).toString('hex');
    return Promise.resolve(context);
  }

  // generate accessToken, refreshToken, csrfToken, save session to cache
  private async generateCsrfToken(
    context: ITokenContext,
  ): Promise<ITokenContext> {
    context.csrfToken = randomBytes(32).toString('hex');
    return Promise.resolve(context);
  }

  //B7 là bước lưu phiên đăng nhập mới vào redis
  private async saveSession(context: ITokenContext): Promise<ITokenContext> {
    const { user, deviceId, refreshToken, csrfToken, sessionId } = context; // hiện tại có những cái này rồi

    if (!user || !deviceId || !refreshToken || !csrfToken || !sessionId) {
      throw new Error(
        'Thiếu thông tin trong context đẻ  khởi tạo phiên đăng nhập',
      );
    }
    // mới khởi tạo nên isRevoke = false
    // tạo dữ liệu phiến
    const sessionData: ISessionData = {
      userId: user.id.toString(),
      deviceId,
      refreshToken,
      csrfToken,
      createdAt: Date.now(),
      lastUsed: Date.now(),
      wasUsed: false,
      isRevoked: false,
      expiresAt: Date.now() + REFRESH_TOKEN_TIME_TO_LIVE * 1000,
    };

    // lấy danh sách session của user từ redis
    const userSessions: string[] =
      (await this.cacheManager.get(
        `user:${user.id}:sessions:${context.role}`,
      )) || [];

    if (userSessions.length >= MAX_SESSION_PER_USER) {
      // tối đa chỉ có 4 session nếu vượt quá thì xóa session cữ nhất

      await this.removeOldestSession(user.id, userSessions, context);
    }

    console.log(
      `Redis key: `,
      `refresh_token:${context.refreshToken}:${context.role}`,
    );

    await Promise.all([
      // lưu sessionData
      this.cacheManager.set(
        `session:${sessionId}:${context.role}`,
        sessionData,
        REFRESH_TOKEN_TTL_MS, // redis tự động hết hạn sau 30 ngày
      ),
      // lấy sessionId thông qua refreshToken
      this.cacheManager.set(
        `refresh_token:${refreshToken}:${context.role}`, // có thể lây sessionid -> sessionData
        sessionId,
        REFRESH_TOKEN_TTL_MS,
      ),

      // lưu danh sách id khi thêm session mới
      this.cacheManager.set(`user:${user.id}:sessions:${context.role}`, [
        ...userSessions,
        sessionId, // lưu thêm vào sessionId đó
      ]),
    ]);

    context.sessionId = sessionId; // gắn sessionId vào content

    return context;
  }

  // xóa phiên cũ nhất, chỉ cho tối đa 4 phiên
  private async removeOldestSession(
    userId: string,
    sessions: string[],
    context: ITokenContext,
  ): Promise<void> {
    let oldestSessionId: string | null = null; // lưu sessionId của session cũ nhất
    let oldestTimeStamp = Infinity;

    for (const sessionId of sessions) {
      const session: ISessionData | undefined = await this.cacheManager.get(
        `session:${sessionId}:${context.role}`,
      );

      if (session && session.createdAt < oldestTimeStamp) {
        oldestTimeStamp = session.createdAt; // cập nhật time cũ nhất
        oldestSessionId = sessionId;
      }
    }

    if (oldestSessionId) {
      const oldestSession: ISessionData | null | undefined =
        await this.cacheManager.get(
          `session:${oldestSessionId}:${context.role}`,
        );

      // lấy dữ liệu oldestSession cũ nhất (sesion cũ nhất)
      if (oldestSession) {
        // nếu có thì đánh dấu session là đã thu hồi và lưu lại vào cache
        // đồng thời cập nhật danh sách sesion của user sau khi loại bỏ
        oldestSession.isRevoked = true; // đã thu hồi cái cũ

        await this.cacheManager.set(
          `session:${oldestSessionId}:${context.role}`,
          oldestSession,
          REFRESH_TOKEN_TTL_MS,
        );
        await this.cacheManager.set(
          `user:${userId}:sessions:${context.role}`,
          sessions.filter((id) => id !== oldestSessionId), // lấy sessionId bỏ sessionId cũ nhất ra khỏi danh sách
        );
      } else {
        this.logger.warn(
          `Không tìm thấy dữ liệu phiên cho sessionId ${oldestSessionId}`,
        );
      }
    }
  }

  // lấy những thông tin cần thiết từ context trả về cho client
  // bao gồm accessToken, expiresAt, tokenType, csrfToken.

  // Các hàm trước đó chuẩn bị dữ liệu đăng nhập → authResponse() đóng gói dữ liệu thành kết quả API
  private async authResponse(
    context: ITokenContext,
    response: Response,
  ): Promise<ILoginResponse> {
    const { accessToken, csrfToken } = context;
    if (!accessToken) {
      throw new Error('Thiếu AccessToken trong context');
    }
    if (!csrfToken) {
      throw new Error('Thiếu CsrfToken trong context');
    }

    const decoded = this.jwtService.decode<IJwtPayload>(accessToken) as {
      exp: number;
    };
    const expiresAt = decoded.exp - Math.floor(Date.now() / 1000);

    response.cookie(REFRESH_TOKEN_COOKIE_NAME, context.refreshToken, {
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      maxAge: REFRESH_TOKEN_TTL_MS, // * 1000 đổi sang ms,
      path: '/v1/api/auth/refresh', // áp dụng cho https://api.example.com/v1/auth/refresh
    });
    return {
      accessToken: accessToken,
      expiresAt: expiresAt.toString(),
      tokenType: 'Bearer',
      csrfToken: csrfToken,
    };
  }

  async validateLogin(email: string, password: string): Promise<any> {
    const user = await this.usersService.findByEmail(email);
    if (!user) {
      return null;
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);

    if (!isPasswordValid) {
      throw new BadRequestException('Mật khẩu hoặc email không đúng');
    }

    return plainToInstance(UserResponseDto, user, {
      excludeExtraneousValues: true,
    });
  }
}
