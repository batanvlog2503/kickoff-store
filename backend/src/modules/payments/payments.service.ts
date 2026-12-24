import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { plainToInstance } from 'class-transformer';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { Order } from '../../entities/order.entity.js';
import { Payment } from '../../entities/payment.entity.js';
import { PaymentTransaction } from '../../entities/payment-transaction.entity.js';
import { isDuplicateError } from '../../common/utils/db-error.util.js';
import { OrderStatus } from '../orders/enums/order-status.enum.js';
import { PaymentMethod } from '../orders/enums/payment-method.enum.js';
import { PaymentStatus } from '../orders/enums/payment-status.enum.js';
import { SepayWebhookDto } from './dto/sepay-webhook.dto.js';
import {
  PaymentResponseDto,
  PaymentTransactionResponseDto,
} from './dto/payment.response.dto.js';
import {
  PaymentRecordStatus,
  TransactionStatus,
} from './enums/payment.enum.js';

// Mã đơn có dạng KO + 6 số ngày + 6 ký tự, xem genOrderCode trong orders.service.ts
const PAYMENT_CODE_PATTERN = /KO\d{6}[0-9A-F]{6}/;

type MatchResult = {
  status: TransactionStatus;
  paymentId: string | null;
  note: string;
};

@Injectable()
export class PaymentsService {
  constructor(
    @InjectRepository(Payment)
    private readonly paymentRepo: Repository<Payment>,
    @InjectRepository(PaymentTransaction)
    private readonly transactionRepo: Repository<PaymentTransaction>,
    @InjectRepository(Order)
    private readonly orderRepo: Repository<Order>,
    private readonly dataSource: DataSource,
    private readonly config: ConfigService,
  ) {}

  // Khách mở trang chuyển khoản. Gọi nhiều lần vẫn chỉ có một khoản thanh toán
  async getOrCreate(
    userId: string,
    orderId: string,
  ): Promise<PaymentResponseDto> {
    // Bước 1: Đơn phải là của chính khách này
    const order = await this.orderRepo.findOne({
      where: { id: orderId, userId },
    });
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');

    if (order.paymentMethod !== PaymentMethod.BANK_TRANSFER) {
      throw new BadRequestException('Đơn này không thanh toán chuyển khoản');
    }

    // Bước 2: Lấy khoản thanh toán đã có
    let payment = await this.paymentRepo.findOne({ where: { orderId } });
    if (payment) return this.toDto(payment);

    // Bước 3: Chưa có thì tạo. Số tiền lấy từ đơn, không nhận từ client
    if (order.status !== OrderStatus.PENDING) {
      throw new BadRequestException('Đơn không còn chờ thanh toán');
    }
    this.getBankInfo(); // chưa cấu hình ngân hàng thì báo lỗi ngay

    // orIgnore: hai request tới cùng lúc thì request sau bỏ qua, không báo lỗi trùng
    await this.paymentRepo
      .createQueryBuilder()
      .insert()
      .values({
        orderId,
        paymentCode: order.orderCode,
        amount: order.totalAmount,
      })
      .orIgnore()
      .execute();
    payment = await this.paymentRepo.findOneOrFail({ where: { orderId } });
    return this.toDto(payment);
  }

  // SePay báo có giao dịch
  async handleWebhook(dto: SepayWebhookDto): Promise<void> {
    try {
      // Transaction: ghi giao dịch và cập nhật đơn phải cùng thành công
      await this.dataSource.transaction(async (manager) => {
        const result = await this.matchPayment(manager, dto);

        await manager.insert(PaymentTransaction, {
          sepayTransactionId: String(dto.id),
          paymentId: result.paymentId,
          amount: dto.transferAmount,
          content: dto.content,
          status: result.status,
          note: result.note,
          rawPayload: { ...dto },
        });

        if (result.status === TransactionStatus.MATCHED) {
          await this.markPaid(manager, result.paymentId!);
        }
      });
    } catch (error) {
      // Trùng sepay_transaction_id nghĩa là đã xử lý rồi: coi như thành công
      // để SePay không gửi lại nữa
      if (isDuplicateError(error)) return;
      throw error;
    }
  }

  // Quyết định giao dịch này là gì. Không chắc chắn thì để admin xem lại
  private async matchPayment(
    manager: EntityManager,
    dto: SepayWebhookDto,
  ): Promise<MatchResult> {
    const needReview = (note: string, paymentId: string | null = null) => ({
      status: TransactionStatus.REVIEW_REQUIRED,
      paymentId,
      note,
    });

    if (dto.transferType === 'out') {
      return {
        status: TransactionStatus.IGNORED,
        paymentId: null,
        note: 'Tiền ra',
      };
    }

    // Bước 1: Tìm mã đơn trong nội dung chuyển khoản
    const code = dto.content.toUpperCase().match(PAYMENT_CODE_PATTERN)?.[0];
    if (!code) return needReview('Nội dung không có mã đơn');

    const payment = await manager.findOne(Payment, {
      where: { paymentCode: code },
    });
    if (!payment) return needReview(`Không có khoản thanh toán cho mã ${code}`);

    // Bước 2: Khóa đơn, để khách không hủy đơn đúng lúc tiền vào
    const order = await manager.findOneOrFail(Order, {
      where: { id: payment.orderId },
      lock: { mode: 'pessimistic_write' },
    });

    if (order.paymentStatus === PaymentStatus.PAID) {
      return needReview('Đơn đã thanh toán trước đó', payment.id);
    }
    if (order.status !== OrderStatus.PENDING) {
      return needReview(`Đơn đang ở trạng thái ${order.status}`, payment.id);
    }

    // Bước 3: Thiếu hay thừa tiền đều không tự xác nhận
    if (dto.transferAmount !== payment.amount) {
      return needReview(
        `Nhận ${dto.transferAmount}, cần ${payment.amount}`,
        payment.id,
      );
    }

    return {
      status: TransactionStatus.MATCHED,
      paymentId: payment.id,
      note: '',
    };
  }

  private async markPaid(manager: EntityManager, paymentId: string) {
    const payment = await manager.findOneByOrFail(Payment, { id: paymentId });
    await manager.update(
      Payment,
      { id: paymentId },
      { status: PaymentRecordStatus.PAID, paidAt: new Date() },
    );
    await manager.update(
      Order,
      { id: payment.orderId },
      { paymentStatus: PaymentStatus.PAID },
    );
  }

  // Admin: 100 giao dịch gần nhất
  async findTransactions(): Promise<PaymentTransactionResponseDto[]> {
    const rows = await this.transactionRepo.find({
      order: { id: 'DESC' },
      take: 100,
    });
    return plainToInstance(PaymentTransactionResponseDto, rows, {
      excludeExtraneousValues: true,
    });
  }

  private getBankInfo() {
    const bankName = this.config.get<string>('BANK_NAME');
    const accountNumber = this.config.get<string>('BANK_ACCOUNT_NUMBER');
    if (!bankName || !accountNumber) {
      throw new ServiceUnavailableException(
        'Cửa hàng chưa cấu hình tài khoản nhận chuyển khoản',
      );
    }
    return { bankName, accountNumber };
  }

  private toDto(payment: Payment): PaymentResponseDto {
    const { bankName, accountNumber } = this.getBankInfo();
    const params = new URLSearchParams({
      bank: bankName,
      acc: accountNumber,
      amount: String(payment.amount),
      des: payment.paymentCode,
    });

    return plainToInstance(
      PaymentResponseDto,
      {
        ...payment,
        bankName,
        accountNumber,
        qrUrl: `https://qr.sepay.vn/img?${params.toString()}`,
      },
      { excludeExtraneousValues: true },
    );
  }
}
