import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { PaymentsService } from './payments.service.js';
import { SepayApiService } from './sepay-api.service.js';

// Phải dài hơn hạn trả tiền (24 giờ), để tiền vào sát giờ vẫn được ghi nhận
const TWO_DAYS_MS = 48 * 60 * 60 * 1000;
const EVERY_MINUTE_MS = 60 * 1000;
const MIN_GAP_MS = 5000; // SePay chỉ cho hỏi 3 lần mỗi giây, nên hỏi thưa ra

// Tự hỏi SePay "có tiền vào chưa". Không cần webhook nên chạy được trên localhost
@Injectable()
export class SepaySyncService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(SepaySyncService.name);
  private timer?: NodeJS.Timeout;
  private lastCheck = 0;

  constructor(
    private readonly sepayApi: SepayApiService,
    private readonly paymentsService: PaymentsService,
  ) {}

  // Mỗi phút hỏi một lần, phòng khi khách đã đóng trang trước khi tiền vào
  onModuleInit() {
    if (!this.sepayApi.isReady()) return;
    this.timer = setInterval(() => this.checkSoon(), EVERY_MINUTE_MS);
  }

  onModuleDestroy() {
    clearInterval(this.timer);
  }

  // Khách đang mở trang chuyển khoản: hỏi ở phía sau, không bắt khách chờ.
  // Nhiều khách cùng mở thì 5 giây cũng chỉ hỏi một lần
  checkSoon(): void {
    if (!this.sepayApi.isReady()) return;
    if (Date.now() - this.lastCheck < MIN_GAP_MS) return;
    this.lastCheck = Date.now();
    void this.check();
  }

  // Hỏi ngay và chờ xong, dùng trước khi hủy đơn quá hạn.
  // Trả về false nếu không hỏi được. Shop không dùng cách này thì không có gì để hỏi
  async checkNow(): Promise<boolean> {
    if (!this.sepayApi.isReady()) return true;
    this.lastCheck = Date.now();
    return this.check();
  }

  // SePay hỏng thì chỉ ghi log, web vẫn chạy và lần sau hỏi lại
  private async check(): Promise<boolean> {
    try {
      const since = new Date(Date.now() - TWO_DAYS_MS);

      // Bước 1: không ai đang chờ trả tiền thì khỏi hỏi
      if (!(await this.paymentsService.hasPendingSince(since))) return true;

      // Bước 2: đọc các khoản tiền vào rồi ghi nhận khoản của KickOff
      const transfers = await this.sepayApi.readTransfers(since);
      await this.paymentsService.saveNewTransfers(transfers);
      return true;
    } catch (error) {
      this.logger.warn(
        `Chưa kiểm tra được tiền vào: ${error instanceof Error ? error.message : 'Không rõ'}`,
      );
      return false;
    }
  }
}
