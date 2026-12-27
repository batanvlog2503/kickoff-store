import { CACHE_MANAGER } from '@nestjs/cache-manager';
import {
  Inject,
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import type { Cache } from 'cache-manager';
import { OrdersService } from '../orders/orders.service.js';
import { clearProductCache } from '../products/product-cache.js';
import { PaymentsService } from './payments.service.js';
import { SepaySyncService } from './sepay-sync.service.js';

const TEN_MINUTES_MS = 10 * 60 * 1000;

// Đơn chuyển khoản không trả tiền thì tự hủy, để áo quay về kho cho người khác mua
@Injectable()
export class UnpaidOrdersService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(UnpaidOrdersService.name);
  private timer?: NodeJS.Timeout;
  private running = false;

  constructor(
    private readonly paymentsService: PaymentsService,
    private readonly sepaySync: SepaySyncService,
    private readonly ordersService: OrdersService,
    @Inject(CACHE_MANAGER) private readonly cache: Cache,
  ) {}

  // 10 phút xem một lần
  onModuleInit() {
    this.timer = setInterval(() => void this.run(), TEN_MINUTES_MS);
  }

  onModuleDestroy() {
    clearInterval(this.timer);
  }

  // Lần trước chưa xong thì bỏ qua lần này. Lỗi thì ghi log, lần sau làm lại
  async run(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      await this.cancelExpiredOrders();
    } catch (error) {
      this.logger.warn(`Chưa hủy được đơn quá hạn: ${getMessage(error)}`);
    } finally {
      this.running = false;
    }
  }

  private async cancelExpiredOrders(): Promise<void> {
    // Bước 1: tìm đơn quá hạn
    if ((await this.paymentsService.findExpiredOrderIds()).length === 0) return;

    // Bước 2: hỏi SePay lần cuối. Không hỏi được thì chưa hủy,
    // vì có thể khách đã chuyển tiền mà web chưa biết
    if (!(await this.sepaySync.checkNow())) return;

    // Bước 3: tìm lại, vì có đơn vừa được ghi nhận tiền ở bước 2, rồi hủy từng đơn
    const orderIds = await this.paymentsService.findExpiredOrderIds();
    for (const id of orderIds) {
      try {
        await this.ordersService.cancelUnpaid(id);
        this.logger.log(`Đã hủy đơn ${id} vì quá hạn trả tiền`);
      } catch (error) {
        // Ví dụ khách vừa tự hủy. Một đơn lỗi không được chặn các đơn còn lại
        this.logger.warn(`Không hủy được đơn ${id}: ${getMessage(error)}`);
      }
    }
    if (orderIds.length > 0) await clearProductCache(this.cache);
  }
}

function getMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Không rõ';
}
