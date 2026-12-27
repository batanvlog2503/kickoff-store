import { CACHE_MANAGER } from '@nestjs/cache-manager';
import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Cache } from 'cache-manager';
import { createHash, randomBytes } from 'node:crypto';
import { Repository } from 'typeorm';
import { User } from '../../entities/user.entity.js';
import { QueueService } from '../queue/queue.service.js';

const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const RESEND_WAIT_MS = 60 * 1000;
const MAX_RESEND_PER_DAY = 5;

const hashToken = (token: string) =>
  createHash('sha256').update(token).digest('hex');

// Xác nhận email: gửi một link bí mật tới email, ai bấm được link thì đúng là chủ email.
// Redis chỉ giữ mã đã băm (verify_email:<mã băm> -> userId), nên lộ Redis cũng không lộ link
@Injectable()
export class EmailVerificationService {
  constructor(
    @InjectRepository(User) private readonly userRepository: Repository<User>,
    private readonly queueService: QueueService,
    @Inject(CACHE_MANAGER) private readonly cache: Cache,
  ) {}

  // Tạo link có hạn 24 giờ rồi đưa thư vào hàng đợi
  async sendLink(userId: string, email: string): Promise<void> {
    const token = randomBytes(32).toString('hex');
    await this.cache.set(
      `verify_email:${hashToken(token)}`,
      userId,
      ONE_DAY_MS,
    );
    await this.queueService.sendMail('send-verify-mail', { email, token });
  }

  // Khách bấm "gửi lại"
  async resend(userId: string): Promise<void> {
    const user = await this.userRepository.findOneBy({ id: userId });
    if (!user) throw new NotFoundException('Không tìm thấy người dùng');
    if (user.emailVerified) {
      throw new BadRequestException('Email này đã được xác nhận rồi');
    }

    await this.checkResendLimit(userId);
    await this.sendLink(user.id, user.email);
  }

  // Cách nhau 1 phút, mỗi ngày tối đa 5 lần: email có thể là của người khác,
  // không được để ai dùng web này gửi thư quấy rầy họ
  private async checkResendLimit(userId: string): Promise<void> {
    const waitKey = `verify_email:wait:${userId}`;
    const countKey = `verify_email:count:${userId}`;
    const count = (await this.cache.get<number>(countKey)) ?? 0;

    if ((await this.cache.get(waitKey)) || count >= MAX_RESEND_PER_DAY) {
      throw new HttpException(
        'Bạn vừa yêu cầu gửi thư, hãy xem cả mục thư rác hoặc thử lại sau',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    await this.cache.set(waitKey, true, RESEND_WAIT_MS);
    await this.cache.set(countKey, count + 1, ONE_DAY_MS);
  }

  // Khách bấm link trong thư. Không xóa mã sau khi dùng: bấm hai lần,
  // hoặc tải lại trang, vẫn báo thành công. Dùng lại mã cũng không làm được gì thêm
  async verify(token: string): Promise<void> {
    const userId = await this.cache.get<string>(
      `verify_email:${hashToken(token)}`,
    );
    if (!userId) {
      throw new BadRequestException('Link không hợp lệ hoặc đã hết hạn');
    }
    await this.userRepository.update({ id: userId }, { emailVerified: true });
  }
}
