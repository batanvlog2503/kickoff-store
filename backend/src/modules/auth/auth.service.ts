import {
  BadRequestException,
  Body,
  ForbiddenException,
  HttpCode,
  HttpStatus,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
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
  AuthUser,
  IJwtPayload,
  ILoginResponse,
  ISessionData,
  ITokenContext,
} from './auth.interface.js';

import * as bcrypt from 'bcrypt';
import { plainToInstance } from 'class-transformer';
import { UserResponseDto } from '../users/dto/user.response.dto.js';
import { UserRole, UserStatus } from '../users/enums/user.enum.js';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import e, { Response } from 'express';
import type { Request } from 'express';
import { JwtService } from '@nestjs/jwt';
import { randomBytes } from 'crypto';
import { AuthRequest } from './dto/auth.request.js';
import { getDeviceName } from '../../common/utils/device.util.js';
import { QueueService } from '../queue/queue.service.js';
import { GoogleAuthService } from './google-auth.service.js';
import { ExceptionsHandler } from '@nestjs/core/exceptions/exceptions-handler.js';

const MAX_SESSION_PER_USER = 5;
const NEW_ACCOUNT_MS = 60 * 1000; // tài khoản tạo chưa tới 1 phút là tài khoản mới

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
    private readonly googleAuthService: GoogleAuthService,
    private readonly queueService: QueueService,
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
      .then((context) => this.openSession(context, response));
  }

  // Đăng nhập bằng Google: chỉ khác bước xác định người dùng,
  // các bước tạo phiên giống hệt đăng nhập bằng mật khẩu
  async authenticateWithGoogle(
    credential: string,
    request: Request,
    response: Response,
  ): Promise<ILoginResponse> {
    // 1. Hỏi Google xem mã có thật không, rồi tìm hoặc tạo tài khoản
    const profile = await this.googleAuthService.getProfile(credential);
    const { user, justLinked, justCreated } =
      await this.googleAuthService.findOrCreateUser(profile);

    // 2. Vừa nối tài khoản cũ với Google thì đăng xuất mọi thiết bị đang dùng mật khẩu cũ
    if (justLinked) await this.revokeAllSessions(user.id);

    // 3. Tài khoản mới thì gửi thư chào mừng
    if (justCreated) {
      await this.queueService.sendAccountMail('send-welcome-mail', {
        email: user.email,
      });
    }

    // 4. Tạo phiên đăng nhập
    const context = await this.createAuthContext(
      { email: user.email, password: '' },
      request,
    );
    this.setContextUser(context, user);
    return this.openSession(context, response);
  }

  // Từ bước 2 tới bước 7, dùng chung cho mọi cách đăng nhập
  private openSession(
    context: ITokenContext,
    response: Response,
  ): Promise<ILoginResponse> {
    return this.revokeExistingDeviceSession(context)
      .then((context) => this.generateAccessToken(context))
      .then((context) => this.generateRefreshToken(context))
      .then((context) => this.generateCsrfToken(context))
      .then((context) => this.saveSession(context))
      .then((context) => this.sendLoginMail(context))
      .then((context) => this.authResponse(context, response));
  }

  // Báo qua email là vừa có đăng nhập
  private async sendLoginMail(context: ITokenContext): Promise<ITokenContext> {
    const { user, request } = context;
    if (!user) return context;

    // Đăng ký xong web tự đăng nhập luôn. Thư chào mừng là đủ, không gửi thêm
    const accountAge = Date.now() - user.createdAt.getTime();
    if (accountAge < NEW_ACCOUNT_MS) return context;

    await this.queueService.sendAccountMail('send-login-mail', {
      email: user.email,
      device: getDeviceName(request?.headers['user-agent']),
      time: new Date().toLocaleString('vi-VN', {
        timeZone: 'Asia/Ho_Chi_Minh',
      }),
    });
    return context;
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

    const ip = request.ip || 'unknown';
    return Buffer.from(`${userAgent}:${ip}`).toString('base64');
  }

  // B2 : Validate dữ liệu email và password
  async validateUser(context: ITokenContext): Promise<ITokenContext> {
    const { email, password } = context.authRequest;
    // Sai email hay sai mật khẩu đều báo cùng một câu.
    // Báo "không có email này" thì người lạ dò được email nào có tài khoản
    const user = await this.findUserOrNull(email);
    const isPasswordValid =
      user !== null && (await this.checkPassword(password, user));
    if (!isPasswordValid) {
      throw new UnauthorizedException('Email hoặc mật khẩu không chính xác');
    }

    this.setContextUser(context, user);
    return context;
  }

  // Tài khoản chỉ dùng Google thì không có mật khẩu, nhập gì cũng là sai
  private async checkPassword(password: string, user: User): Promise<boolean> {
    if (!user.passwordHash) return false;
    return bcrypt.compare(password, user.passwordHash);
  }

  // Ghi người dùng vào context, tài khoản bị khóa thì dừng lại
  private setContextUser(context: ITokenContext, user: User): void {
    if (user.status !== UserStatus.ACTIVE) {
      throw new ForbiddenException('Tài khoản đã bị khóa hoặc chưa kích hoạt');
    }
    const savedUser = plainToInstance(UserResponseDto, user, {
      excludeExtraneousValues: true,
    });

    context.user = savedUser;

    context.role = user.role;
  }

  // findByEmail ném lỗi 404 khi không có email, ở đây đổi thành null
  private async findUserOrNull(email: string) {
    try {
      return await this.usersService.findByEmail(email);
    } catch (error) {
      if (error instanceof NotFoundException) return null;
      throw error;
    }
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
      const listKey = `user:${user.id}:sessions`;
      const sessionIds =
        (await this.cacheManager.get<string[]>(listKey)) ?? [];
      const keptIds: string[] = [];

      for (const sessionId of sessionIds) {
        const session = await this.cacheManager.get<ISessionData>(
          `session:${sessionId}`,
        );
        if (session?.deviceId === deviceId) {
          await this.revokeSavedSession(sessionId, session);
          this.logger.log(`Đã thu hồi phiên cũ ${sessionId} của cùng thiết bị`);
        } else {
          keptIds.push(sessionId);
        }
      }

      await this.cacheManager.set(listKey, keptIds);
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
      role: context.user.role,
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

    // Các phiên khác của user. Làm mới token thì vẫn dùng mã phiên cũ,
    // nên phải bỏ nó ra trước, nếu không danh sách sẽ có hai dòng giống nhau
    const listKey = `user:${user.id}:sessions`;
    const savedIds = (await this.cacheManager.get<string[]>(listKey)) ?? [];
    const otherIds = await this.keepNewestSessions(
      savedIds.filter((id) => id !== sessionId),
    );

    await Promise.all([
      // lưu sessionData
      this.cacheManager.set(
        `session:${sessionId}`,
        sessionData,
        REFRESH_TOKEN_TTL_MS, // redis tự động hết hạn sau 30 ngày
      ),
      // lấy sessionId thông qua refreshToken
      this.cacheManager.set(
        `refresh_token:${refreshToken}`, // có thể lây sessionid -> sessionData
        sessionId,
        REFRESH_TOKEN_TTL_MS,
      ),

      // lưu danh sách id khi thêm session mới
      this.cacheManager.set(listKey, [...otherIds, sessionId]),
    ]);

    context.sessionId = sessionId; // gắn sessionId vào content

    return context;
  }

  // Mỗi tài khoản tối đa MAX_SESSION_PER_USER thiết bị. Sắp thêm một phiên mới
  // nên các phiên cũ chỉ được giữ nhiều nhất MAX - 1, thu hồi phiên lâu không dùng nhất.
  // Trả về mã của các phiên được giữ lại
  private async keepNewestSessions(sessionIds: string[]): Promise<string[]> {
    // Bước 1: đọc phiên, bỏ những mã đã hết hạn hoặc đã thu hồi
    const active: { id: string; session: ISessionData }[] = [];
    for (const id of sessionIds) {
      const session = await this.cacheManager.get<ISessionData>(
        `session:${id}`,
      );
      if (session && !session.isRevoked) active.push({ id, session });
    }

    // Bước 2: mới dùng nhất đứng trước
    active.sort((a, b) => b.session.lastUsed - a.session.lastUsed);
    const kept = active.slice(0, MAX_SESSION_PER_USER - 1);
    const removed = active.slice(MAX_SESSION_PER_USER - 1);

    // Bước 3: thu hồi phần thừa
    for (const { id, session } of removed) {
      await this.revokeSavedSession(id, session);
      this.logger.log(`Quá ${MAX_SESSION_PER_USER} thiết bị, thu hồi phiên ${id}`);
    }
    return kept.map(({ id }) => id);
  }

  // Thu hồi một phiên: access token bị JwtStrategy từ chối ngay,
  // refresh token bị xóa nên không xin lại token được nữa
  private async revokeSavedSession(
    sessionId: string,
    session: ISessionData,
  ): Promise<void> {
    await this.cacheManager.del(`refresh_token:${session.refreshToken}`);
    await this.cacheManager.set(
      `session:${sessionId}`,
      { ...session, isRevoked: true },
      Math.max(session.expiresAt - Date.now(), 1000),
    );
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
      ...this.getCookieSecurity(),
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

  // Ở máy: http nên secure phải là false.
  // Khi deploy, frontend và backend khác tên miền thì trình duyệt chỉ gửi cookie
  // nếu có secure (https) và sameSite 'none'
  private getCookieSecurity() {
    const isProduction = process.env.NODE_ENV === 'production';
    return {
      secure: isProduction,
      sameSite: isProduction ? ('none' as const) : ('lax' as const),
    };
  }

  async validateLogin(email: string, password: string): Promise<any> {
    const user = await this.usersService.findByEmail(email);
    if (!user) {
      return null;
    }

    const isPasswordValid = await this.checkPassword(password, user);

    if (!isPasswordValid) {
      throw new BadRequestException('Mật khẩu hoặc email không đúng');
    }

    return plainToInstance(UserResponseDto, user, {
      excludeExtraneousValues: true,
    });
  }

  /// refresh

  async refreshToken(
    request: Request,

    response: Response,
  ): Promise<ILoginResponse> {
    try {
      const refreshToken: string | undefined = request.cookies[
        REFRESH_TOKEN_COOKIE_NAME
      ] as string | undefined;

      const csrfToken = request.headers['x-csrf-token'] as string;
      if (!refreshToken || !csrfToken) {
        throw new UnauthorizedException(
          'Yêu cầu không hợp lệ csrfToken or refreshToken',
        );
      }

      const context: ITokenContext = {
        refreshToken: refreshToken,
        csrfToken: csrfToken,
        role: undefined,
        authRequest: {} as AuthRequest,
        user: null,
        deviceId: '',
        request,
      };

      return await Promise.resolve(context)
        .then((context) => this.checkSession(context))
        .then((context) => this.generateAccessToken(context))
        .then((context) => this.generateRefreshToken(context))
        .then((context) => this.generateCsrfToken(context))
        .then((context) => this.saveSession(context))
        .then((context) => this.authResponse(context, response));
    } catch (error) {
      this.logger.error(
        'Login thất bại',
        error instanceof Error ? error.stack : String(error),
      );
      throw error; // ném lại để filter xử lý
    }
  }
  // đã có refreshToken và csrfToken bên trong ITokenContext rồi
  private async checkSession(context: ITokenContext): Promise<ITokenContext> {
    if (!context.refreshToken || !context.csrfToken) {
      throw new UnauthorizedException(
        'Yêu cầu không hợp lệ csrfToken or refreshToken',
      );
    }

    const sessionId: string | null | undefined = await this.cacheManager.get(
      `refresh_token:${context.refreshToken}`,
    );

    if (!sessionId) {
      throw new UnauthorizedException(
        'Refresh Token không hợp lệ hoặc đã hết hạn!',
      );
    }
    context.sessionId = sessionId;
    // khi có sessionId lấy được sessionData

    const session: ISessionData | undefined = await this.cacheManager.get(
      `session:${sessionId}`,
    );

    if (!session) {
      throw new UnauthorizedException('Không tìm thấy thông tin của phiên');
    }

    if (session.csrfToken !== context.csrfToken) {
      throw new UnauthorizedException('Csrf token không chính xác');
    }
    if (session.isRevoked) {
      throw new UnauthorizedException(
        'Phiên đăng nhập đã bị thu hồi',
      );
    }

    if (session.expiresAt < Date.now()) {
      throw new UnauthorizedException('Refresh Token  đã hết hạn');
    }

    const user = await this.usersService.findById(session.userId);

    if (!user) {
      throw new UnauthorizedException('Không tìm thấy user phù hợp');
    }

    context.user = user;

    // đánh dấu isRevoked là đã sử dụng

    session.isRevoked = true;

    ((session.wasUsed = true), (session.lastUsed = Date.now()));

    await this.cacheManager.set(`session:${sessionId}`, session);

    context.deviceId = session.deviceId;

    context.role = user.role;
    return context;
  }

  async logout(request: Request, response: Response): Promise<void> {
    const user = request.user as AuthUser; // { id, role, sessionId }
    if (!user)
      throw new UnauthorizedException('Không xác định được người dùng');

    const context: ITokenContext = {
      deviceId: this.generateDeviceId(request),
      authRequest: {} as AuthRequest,
      user: { id: user.id } as UserResponseDto,
      sessionId: user.sessionId, // phiên hiện tại, chính xác hơn deviceId
      request,
    };

    await this.findUserSessions(context)
      .then((c) => this.loadCurrentSession(c))
      .then((c) => this.revokeSession(c))
      .then((c) => this.removeSessionFromUser(c))
      .then((c) => this.clearRefreshTokenCookie(c, response));
  }

  //B1 findUserSessions lấy danh sách session của user này
  async findUserSessions(context: ITokenContext): Promise<ITokenContext> {
    if (!context.user) {
      throw new UnauthorizedException('Không xác định được user hợp lệ');
    }

    const sessions: string[] | null | undefined = await this.cacheManager.get<
      string[]
    >(`user:${context.user.id}:sessions`);

    context.userSessions = sessions;

    return context;
  }

  //B2: tìm session phù hợp để gắn vào context
  // là session hienej tại gắn với deviceId
  private async loadCurrentSession(
    context: ITokenContext,
  ): Promise<ITokenContext> {
    if (context.sessionId) {
      context.session =
        (await this.cacheManager.get<ISessionData>(
          `session:${context.sessionId}`,
        )) ?? null;
    }
    return context;
  }

  //B3: thu hồi session đso và xóa refreshToken và thay đối sesison đó thông qua sessionId trong redis

  private async revokeSession(context: ITokenContext): Promise<ITokenContext> {
    if (!context.session || !context.sessionId) {
      // không tìm thấy phiên thì không revokeExistingDeviceSession
      return context;

      // do nó làm gì tìm thấy phiên nên cho chạy tiếp trong pipeline
    }

    if (!context.user) {
      // cần biết session này của user nào
      throw new UnauthorizedException('Không xác định được user hợp lệ'); // dừng hoàn toàn flow
    }

    context.session.isRevoked = true; // đánh dấu thu hồi và set lại trong redis

    await this.cacheManager.set(
      `session:${context.sessionId}`,
      context.session,
    );

    // xóa refreshToken của session này vì đã bị vô hiệu hóa không dùng nữa

    await this.cacheManager.del(
      `refresh_token:${context.session.refreshToken}`,
    );

    this.logger.warn(
      `Đã vô hiệu hóa phiên ${context.sessionId} của người dùng ${context.user.id} trên thiết bị ${context.deviceId}`,
    );
    return context;
  }

  // khi đã thu hồi phiên đó và xóa refreshToken trong redis
  // thì tất nhiên phải thay đổi danh sách phiên trong user trongt redis
  // bỏ sessionId của phiên đó ra khỏi sessions

  private async removeSessionFromUser(
    context: ITokenContext,
  ): Promise<ITokenContext> {
    if (!context.user) {
      throw new UnauthorizedException('Không xác định được user hợp lệ');
    }
    if (!context.sessionId) {
      return context;
    }

    const updateSessions = context.userSessions?.filter(
      (id) => id !== context.sessionId,
    );

    await this.cacheManager.set(
      `user:${context.user.id}:sessions`,
      updateSessions,
    );

    this.logger.log(
      `Đã cập nhật danh sách phiên của người dùng ${context.user.id}`,
    );

    return context;
  }

  // b5. Xóa cookie ở browser set value cho cookie  = " và maxage hết hạn ngay"

  private async clearRefreshTokenCookie(
    context: ITokenContext,
    response: Response,
  ): Promise<ITokenContext> {
    response.cookie(REFRESH_TOKEN_COOKIE_NAME, '', {
      httpOnly: true,
      ...this.getCookieSecurity(),
      maxAge: 0,
      path: '/v1/api/auth/refresh',
    });
    return context;
  }

  //b6: Blacklist là danh sách những AccessToken thu hồi dù chưa hết hạn

  private async addTokenToBlackList(context: ITokenContext) {
    const authHeader = context?.request?.headers?.authorization;

    // lấy "Bearer {{token}}"

    if (!authHeader) {
      return Promise.resolve(context);
    }
    const token = authHeader.substring(7); // bỏ Bearer

    try {
      const payload = this.jwtService.verify<IJwtPayload>(token); // verify token

      const now = Math.floor(Date.now() / 1000);

      const ttl = payload.exp - now;

      if (ttl > 0) {
        // blacklist:token:ABC → true cấm sử dụng ví dụ còn 10 phút accessToken hết hạn thì blacklist hết hạn theo ttl
        await this.cacheManager.set(
          `blacklist:token:${token}`,
          true,
          ttl * 1000,
        );

        this.logger.log(
          `Đã thêm accessToken vào blacklis, hết hạn sau: ${ttl} giây`,
        );

        const blacklist = await this.cacheManager.get(
          `blacklist:token:${token}`,
        );
      }
    } catch (error) {
      this.logger.error(`Lỗi khi thêm AccessToken vào blacklist`);
    }
  }

  async revokeAllSessions(userId: string): Promise<void> {
    const listKey = `user:${userId}:sessions`; // tát cả các sessionId
    const sessionIds =
      (await this.cacheManager.get<string[]>(`user:${userId}:sessions`)) ?? [];

    await Promise.all(
      sessionIds.map(async (sid) => {
        const session = await this.cacheManager.get<ISessionData>(
          `session:${sid}`,
        ); // tìm từng session
        if (session) await this.revokeSavedSession(sid, session);
      }),
    );
  }
}

// POST /v1/api/auth/login  { email, password }
//   │
//   ▼
// 0. createAuthContext   tạo context ban đầu
// 1. validateUser        kiểm tra email, mật khẩu, trạng thái
// 2. revokeExistingDeviceSession   thu hồi phiên cũ của cùng thiết bị
// 3. generateAccessToken ký JWT (sub, role, sid)
// 4. generateRefreshToken  chuỗi ngẫu nhiên 64 hex
// 5. generateCsrfToken   chuỗi ngẫu nhiên 64 hex
// 6. saveSession         ghi Redis, giới hạn 5 phiên
// 7. authResponse        set cookie + trả JSON
