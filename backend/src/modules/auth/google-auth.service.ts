import {
  ConflictException,
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { OAuth2Client } from 'google-auth-library';
import { Repository } from 'typeorm';
import { isDuplicateError } from '../../common/utils/db-error.util.js';
import { User } from '../../entities/user.entity.js';

// Những gì cần lấy từ tài khoản Google
export interface IGoogleProfile {
  googleId: string; // không bao giờ đổi, còn email thì có thể đổi
  email: string;
  fullName: string;
}

export interface IGoogleUser {
  user: User;
  justLinked: boolean; // true: tài khoản mật khẩu cũ vừa được nối với Google
  justCreated: boolean; // true: tài khoản vừa được tạo
}

// Đăng nhập bằng Google: kiểm tra mã Google gửi, rồi tìm hoặc tạo tài khoản
@Injectable()
export class GoogleAuthService {
  private readonly logger = new Logger(GoogleAuthService.name);
  private readonly googleClient = new OAuth2Client();

  constructor(
    private readonly configService: ConfigService,
    @InjectRepository(User) private readonly userRepository: Repository<User>,
  ) {}

  // Bước 1: hỏi thư viện của Google xem mã có thật không.
  // Không bao giờ tin email do trình duyệt tự gửi lên, vì ai cũng sửa được
  async getProfile(credential: string): Promise<IGoogleProfile> {
    const clientId = this.configService.get<string>('GOOGLE_CLIENT_ID');
    if (!clientId) {
      throw new ServiceUnavailableException(
        'Chưa cài đặt đăng nhập bằng Google',
      );
    }

    const payload = await this.verify(credential, clientId);
    if (!payload?.email || !payload.email_verified) {
      throw new UnauthorizedException('Email Google chưa được xác minh');
    }

    const email = payload.email.toLowerCase();
    return {
      googleId: payload.sub,
      email,
      // Cột full_name dài tối đa 150 ký tự
      fullName: (payload.name || email.split('@')[0]).slice(0, 150),
    };
  }

  private async verify(credential: string, clientId: string) {
    try {
      // Kiểm tra chữ ký, hạn dùng, và audience: mã phải cấp cho đúng web của mình
      const ticket = await this.googleClient.verifyIdToken({
        idToken: credential,
        audience: clientId,
      });
      return ticket.getPayload();
    } catch (error) {
      this.logger.warn(
        `Mã Google không hợp lệ: ${error instanceof Error ? error.name : 'Không rõ'}`,
      );
      throw new UnauthorizedException(
        'Đăng nhập Google không hợp lệ, hãy thử lại',
      );
    }
  }

  // Bước 2: tìm tài khoản, chưa có thì tạo
  async findOrCreateUser(profile: IGoogleProfile): Promise<IGoogleUser> {
    // Đã từng đăng nhập Google
    const linkedUser = await this.userRepository.findOneBy({
      googleId: profile.googleId,
    });
    if (linkedUser) {
      return { user: linkedUser, justLinked: false, justCreated: false };
    }

    // Đã đăng ký bằng mật khẩu với cùng email
    const sameEmailUser = await this.userRepository.findOneBy({
      email: profile.email,
    });
    if (sameEmailUser) return this.linkUser(sameEmailUser, profile.googleId);

    return this.createUser(profile);
  }

  // Chưa xác nhận email vẫn đăng nhập được, nên người lạ có thể đã đăng ký trước
  // bằng email của bạn. Vì vậy khi nối với Google phải bỏ mật khẩu cũ,
  // nếu không họ vẫn vào chung tài khoản được. Đặt mật khẩu mới ở "Quên mật khẩu"
  private async linkUser(user: User, googleId: string): Promise<IGoogleUser> {
    // Email đã nối với một tài khoản Google khác
    if (user.googleId) {
      throw new ConflictException('Email này đã nối với tài khoản Google khác');
    }
    user.googleId = googleId;
    user.passwordHash = null;
    user.emailVerified = true; // Google đã kiểm tra email này
    const savedUser = await this.userRepository.save(user);
    return { user: savedUser, justLinked: true, justCreated: false };
  }

  private async createUser(profile: IGoogleProfile): Promise<IGoogleUser> {
    const user = this.userRepository.create({
      ...profile,
      passwordHash: null,
      emailVerified: true, // Google đã kiểm tra email này
    });
    try {
      const savedUser = await this.userRepository.save(user);
      return { user: savedUser, justLinked: false, justCreated: true };
    } catch (error) {
      // Bấm hai lần liên tiếp: lần kia vừa tạo xong
      if (isDuplicateError(error)) {
        throw new ConflictException('Tài khoản vừa được tạo, hãy thử lại');
      }
      throw error;
    }
  }
}
