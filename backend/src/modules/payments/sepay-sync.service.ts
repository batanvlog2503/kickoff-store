import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { PaymentsService } from './payments.service.js';
import { SepayApiService } from './sepay-api.service.js';

const ONE_DAY_MS = 24 * 60 * 60 * 1000;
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

  // SePay hỏng thì chỉ ghi log, web vẫn chạy và lần sau hỏi lại
  private async check(): Promise<void> {
    try {
      const since = new Date(Date.now() - ONE_DAY_MS);

      // Bước 1: không ai đang chờ trả tiền thì khỏi hỏi
      if (!(await this.paymentsService.hasPendingSince(since))) return;

      // Bước 2: đọc các khoản tiền vào rồi ghi nhận khoản của KickOff
      const transfers = await this.sepayApi.readTransfers(since);
      await this.paymentsService.saveNewTransfers(transfers);
    } catch (error) {
      this.logger.warn(
        `Chưa kiểm tra được tiền vào: ${error instanceof Error ? error.message : 'Không rõ'}`,
      );
    }
  }
}
