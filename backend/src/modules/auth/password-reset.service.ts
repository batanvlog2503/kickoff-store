import { CACHE_MANAGER } from '@nestjs/cache-manager';
import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { UsersService } from '../users/users.service.js';
import type { Cache } from 'cache-manager';
import * as crypto from 'crypto';
import e, { Response } from 'express';
import type { Request } from 'express';
import { ForgotPasswordRequest } from './dto/forgot-password.request.js';
import { IForgotPasswordContext } from './auth.interface.js';
import { randomBytes } from 'crypto';
import { QueueService } from '../queue/queue.service.js';
import { ResetPasswordRequest } from './dto/reset-password.request.js';
import { AuthService } from './auth.service.js';
// đầu file service
const PASSWORD_RESET_MAX_ATTEMPTS_PER_IP = 10;
const PASSWORD_RESET_WINDOW = 60 * 60; // trong 1h
const PASSWORD_RESET_MAX_ATTEMPTS = 3;
const PASSWORD_RESET_TOKEN_TTL_MS = 60 * 60 * 1000; // 1 giờ (mili giây)
const PASSWORD_RESET_LOCKOUT = 24 * 60 * 60; // thời gian khóa 24h
@Injectable()
export class PasswordResetService {
  // service trong cùng 1 module có thể khai báo trong provider của module
  // thì có thể inject được cho nhau
  private readonly logger = new Logger(PasswordResetService.name);
  constructor(
    private readonly usersService: UsersService,
    private readonly queueService: QueueService,

    private readonly authService: AuthService,
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
  ) {}

  // forgot-password

  async forgotPassword(
    forgotPasswordRequest: ForgotPasswordRequest,
    request: Request,
  ): Promise<{ message: string }> {
    try {
      const context: IForgotPasswordContext = {
        email: forgotPasswordRequest.email,
        ip: request.ip,
      };

      return await Promise.resolve(context)
        // Đếm số lần gửi trước khi tìm email, để không ai thử được nhiều email liên tục
        .then((context) => this.checkPasswordResetRateLimit(context))
        .then((context) => this.checkEmailExists(context))

        .then((context) => this.generateResetToken(context))
        .then((context) => this.saveResetToken(context))
        .then((context) => this.sendResetMail(context))
        .then((context) => this.getResponse(context));
    } catch (error) {
      // Email không có tài khoản: vẫn trả lời như bình thường,
      // nếu không người lạ sẽ dò được email nào đã đăng ký
      if (error instanceof NotFoundException) return { message: '' };

      if (!(error instanceof HttpException)) {
        this.logger.error(
          `Lỗi trong quá trình quên mật khẩu cho ${forgotPasswordRequest.email}`,
          error instanceof Error ? error.stack : String(error),
        );
      }
      throw error; // ném lên AllExceptionFilters

      // nếu không throw thì Kết quả: request vẫn thành công, client nhận 200, chỉ có log ghi lại lỗi.
    }
  }

  private async checkEmailExists(
    context: IForgotPasswordContext,
  ): Promise<IForgotPasswordContext> {
    const user = await this.usersService.findByEmail(context.email);
    if (!user) {
      throw new NotFoundException('User không tồn tại để lấy lại mật khẩu');
    }

    context.user = user;

    return context;
  }
  private async hit(key: string, max: number): Promise<void> {
    const lockKey = `${key}:locked`; // trra về true hoặc false
    // `password_reset:email:${context.email}`,
    //   `password_reset:ip:${context.ip}`,

    //sẽ có 2 loại lockkey
    if (await this.cacheManager.get(lockKey)) {
      this.logger.warn(`Yêu cầu bị từ chối do đang bị khóa: ${key}`);
      throw new HttpException(
        'Quá nhiều yêu cầu đặt lại mật khẩu, hãy thử lại sau',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const attempts = ((await this.cacheManager.get<number>(key)) ?? 0) + 1;
    await this.cacheManager.set(key, attempts, PASSWORD_RESET_WINDOW * 1000);

    if (attempts > max) {
      await this.cacheManager.set(lockKey, true, PASSWORD_RESET_LOCKOUT * 1000);
      this.logger.warn(`Vượt giới hạn đặt lại mật khẩu, khóa 24h: ${key}`);
      throw new HttpException(
        'Quá nhiều yêu cầu đặt lại mật khẩu, hãy thử lại sau',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  private async checkPasswordResetRateLimit(
    context: IForgotPasswordContext,
  ): Promise<IForgotPasswordContext> {
    await this.hit(
      `password_reset:email:${context.email}`,
      PASSWORD_RESET_MAX_ATTEMPTS,
    );
    if (context.ip) {
      await this.hit(
        `password_reset:ip:${context.ip}`,
        PASSWORD_RESET_MAX_ATTEMPTS_PER_IP,
      );
    }
    return context;
  }

  private async generateResetToken(
    context: IForgotPasswordContext,
  ): Promise<IForgotPasswordContext> {
    if (!context.user) {
      return context; // lấy ở checkEmailExists
    }

    const resetToken = randomBytes(32).toString('hex');

    const hashedToken = crypto
      .createHash('sha256')
      .update(resetToken)
      .digest('hex');

    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 tiếng

    context.resetToken = resetToken;
    context.hashedToken = hashedToken;
    context.expiresAt = expiresAt;
    return context;
  }

  private async saveResetToken(
    context: IForgotPasswordContext,
  ): Promise<IForgotPasswordContext> {
    try {
      if (!context.user || !context.hashedToken) return context;

      const userId = context.user.id;
      const indexKey = `password_reset:user:${userId}`; // key resetToken của mỗi user

      // vô hiệu token cũ của user (mỗi user chỉ 1 token có hiệu lực)
      // kiểu tránh spam gửi nhiều email với nhiều resetToken ở mỗi link
      const oldHash = await this.cacheManager.get<string>(indexKey);

      // xóa token cũ đi
      if (oldHash) await this.cacheManager.del(`password_reset:${oldHash}`);
      // password_reset:${oldHash} là nơi lưu hashedToken cũ để tranh spam

      // Key 1: password_reset:<hashedToken>  →  { userId }
      // Key 2: password_reset:user:<userId>  →  <hashedToken>
      // Key 1: biết token, tra ra user
      // Key 2: biết user, tra ra token

      // chiều 1: token => user lúc user bấm link thì chỉ có token thì sẽ ra được userId
      // chiều 2: có userId lúc yêu cầu quên mật khẩu
      const ttl = PASSWORD_RESET_TOKEN_TTL_MS;
      await Promise.all([
        this.cacheManager.set(
          `password_reset:${context.hashedToken}`,
          { userId },
          ttl,
        ),
        this.cacheManager.set(indexKey, context.hashedToken, ttl),
      ]);

      return context;
    } catch (error) {
      this.logger.error(
        `Lỗi khi lưu token đặt lại mật khẩu: ${error instanceof Error ? error.message : 'Không xác định'}`,
      );
      throw new InternalServerErrorException(
        'Không thể xử lý yêu cầu đặt lại mật khẩu',
      );
    }
  }

  //B5: sendResetMail thêm email vào hàng đợi

  private async sendResetMail(
    context: IForgotPasswordContext,
  ): Promise<IForgotPasswordContext> {
    try {
      if (!context.user || !context.resetToken) return context;

      await this.queueService.addJob<{ email: string; token: string }>(
        'send-reset-mail',
        { email: context.email, token: context.resetToken },

        undefined,
      );
      this.logger.log(`Đã thêm Email vào hàng đợi từ: AuthService`);
      //
    } catch (error) {
      this.logger.error(
        'Không thể đưa mail đặt lại mật khẩu vào hàng đợi',
        error instanceof Error ? error.stack : String(error),
      );
    }
    return context;
  }

  private async getResponse(
    context: IForgotPasswordContext,
  ): Promise<{ message: string }> {
    if (context.hashedToken) delete context.hashedToken;
    if (context.resetToken) delete context.resetToken;

    return Promise.resolve({
      message: 'Nếu email tồn tại, chúng tôi đã gửi hướng dẫn đặt lại mật khẩu',
    });
  }

  // bấm vào link → FE gửi { token: "abc", newPassword }
  async resetPassword(
    dto: ResetPasswordRequest, // token là resetToken, newPassword
  ): Promise<{ message: string }> {
    const { userId, hashedToken } = await this.verifyResetToken(dto.token);

    // 1. đổi mật khẩu (bcrypt hash trong UsersService)
    await this.usersService.updatePassword(userId, dto.newPassword);

    // 2. token chỉ dùng một lần
    await Promise.all([
      this.cacheManager.del(`password_reset:${hashedToken}`),
      this.cacheManager.del(`password_reset:user:${userId}`),
    ]);

    // 3. đăng xuất mọi thiết bị
    await this.authService.revokeAllSessions(userId);

    return { message: 'Đặt lại mật khẩu thành công, hãy đăng nhập lại' };
  }

  // bấm vào link
  private async verifyResetToken(
    token: string,
  ): Promise<{ userId: string; hashedToken: string }> {
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
    const data = await this.cacheManager.get<{ userId: string }>(
      `password_reset:${hashedToken}`,
    );

    // kkhoong cần phải hash rôi  check giống nhau mà chỉ cần hashed
    // xem kiểm tra token đó có userId nào không là được
    if (!data) {
      throw new BadRequestException('Token không hợp lệ hoặc đã hết hạn');
    }
    return { userId: data.userId, hashedToken };
  }
}

// Vấn đề gốc

// Redis giống một cái tủ có nhiều ngăn, mỗi ngăn có nhãn (tên key). Bạn chỉ mở được ngăn khi biết nhãn. Bạn không thể hỏi “ngăn nào chứa Tân?” mà phải biết nhãn trước.

// Key 1: nhãn là token
// nhãn: password_reset:H1   →  bên trong: { userId: 12 }

// Dùng khi user bấm link: server có token, băm ra H1, mở ngăn có nhãn H1, thấy userId 12. Tốt.

// Tình huống phát sinh

// Tân bấm “quên mật khẩu” lần hai. Server biết userId = 12, muốn xóa token cũ. Nhưng token cũ nằm ở ngăn nhãn password_reset:H1, mà server không biết H1 là gì (chỉ biết user 12). Không thể mở ngăn đó, cũng không thể “tìm ngăn nào chứa userId 12” vì Redis không làm được vậy.

// Key 2: nhãn là userId (cuốn sổ mục lục)
// nhãn: password_reset:user:12   →  bên trong: "H1"

// Đây là cuốn sổ mục lục: biết userId 12 thì mở ra thấy ngay “token của bạn là H1”. Từ đó mới mở được ngăn password_reset:H1 để xóa.

// Tóm lại
// Câu hỏi	Dùng key nào
// Có token, muốn biết của user nào (lúc đặt lại mật khẩu)	Key 1: nhãn token
// Có user, muốn biết token của họ là gì (lúc dọn token cũ)	Key 2: nhãn userId

// Lưu “ngược nhau” chính là để tra được cả hai chiều, vì Redis chỉ tra theo nhãn.

// Nếu bạn không cần giữ quy tắc “mỗi user chỉ một token”, có thể bỏ Key 2 và chỉ dùng Key 1, code đơn giản hơn nhưng các link cũ vẫn dùng được đến khi hết hạn.
