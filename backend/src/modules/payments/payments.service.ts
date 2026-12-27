import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { plainToInstance } from 'class-transformer';
import { DataSource, EntityManager, In, MoreThan, Repository } from 'typeorm';
import { Order } from '../../entities/order.entity.js';
import { Payment } from '../../entities/payment.entity.js';
import { PaymentTransaction } from '../../entities/payment-transaction.entity.js';
import { isDuplicateError } from '../../common/utils/db-error.util.js';
import { OrderMailService } from '../orders/order-mail.service.js';
import { OrderStatus } from '../orders/enums/order-status.enum.js';
import { PaymentMethod } from '../orders/enums/payment-method.enum.js';
import { PaymentStatus } from '../orders/enums/payment-status.enum.js';
import { findPaymentCode } from './find-payment-code.js';
import { getExpiredBefore, getPaymentDeadline } from './payment-deadline.js';
import type { IBankTransfer } from './sepay-api.service.js';
import { SepayWebhookDto } from './dto/sepay-webhook.dto.js';
import {
  PaymentResponseDto,
  PaymentTransactionResponseDto,
} from './dto/payment.response.dto.js';
import {
  PaymentRecordStatus,
  TransactionStatus,
} from './enums/payment.enum.js';

// Một khoản tiền cần ghi lại, dù biết được từ webhook hay do web tự hỏi SePay
type Transfer = IBankTransfer & {
  isIncoming: boolean; // tiền vào hay tiền ra
  rawPayload: object;
};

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
    private readonly orderMail: OrderMailService,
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
    if (payment) return this.toDto(payment, order);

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
    return this.toDto(payment, order);
  }

  // Cách 1: SePay tự gọi vào báo có giao dịch (webhook)
  async handleWebhook(dto: SepayWebhookDto): Promise<void> {
    await this.saveTransfer({
      reference: dto.referenceCode || String(dto.id),
      isIncoming: dto.transferType === 'in',
      amount: dto.transferAmount,
      content: dto.content,
      rawPayload: { ...dto },
    });
  }

  // Cách 2: web tự hỏi SePay (sepay-sync.service.ts)
  async saveNewTransfers(transfers: IBankTransfer[]): Promise<void> {
    // Bước 1: tài khoản còn nhận tiền của việc khác, chỉ giữ khoản có mã đơn KickOff
    const ours = transfers.filter((item) => findPaymentCode(item.content));
    if (ours.length === 0) return;

    // Bước 2: bỏ những khoản đã ghi ở lần hỏi trước
    const saved = await this.transactionRepo.findBy({
      reference: In(ours.map((item) => item.reference)),
    });
    const savedReferences = saved.map((item) => item.reference);

    // Bước 3: ghi từng khoản còn lại
    for (const item of ours) {
      if (savedReferences.includes(item.reference)) continue;
      await this.saveTransfer({
        ...item,
        isIncoming: true,
        rawPayload: { ...item },
      });
    }
  }

  // Từ lúc "since" có khoản nào còn chờ tiền không
  hasPendingSince(since: Date): Promise<boolean> {
    return this.paymentRepo.existsBy({
      status: PaymentRecordStatus.PENDING,
      createdAt: MoreThan(since),
    });
  }

  // Đơn chuyển khoản quá hạn mà chưa thấy đồng nào.
  // Khách có chuyển nhưng sai số tiền thì không tự hủy, để admin xử lý
  async findExpiredOrderIds(): Promise<string[]> {
    const orders = await this.orderRepo
      .createQueryBuilder('o')
      .select('o.id', 'id')
      .where('o.paymentMethod = :method', {
        method: PaymentMethod.BANK_TRANSFER,
      })
      .andWhere('o.status = :status', { status: OrderStatus.PENDING })
      .andWhere('o.paymentStatus <> :paid', { paid: PaymentStatus.PAID })
      .andWhere('o.placedAt < :before', { before: getExpiredBefore() })
      .andWhere(
        `NOT EXISTS (
          SELECT 1 FROM payment_transactions t
          JOIN payments p ON p.id = t.payment_id
          WHERE p.order_id = o.id
        )`,
      )
      .orderBy('o.id', 'ASC')
      .getRawMany<{ id: string }>();
    return orders.map((order) => order.id);
  }

  private async saveTransfer(transfer: Transfer): Promise<void> {
    try {
      // Transaction: ghi giao dịch và cập nhật đơn phải cùng thành công
      const paidOrderId = await this.dataSource.transaction(async (manager) => {
        const result = await this.matchPayment(manager, transfer);

        await manager.insert(PaymentTransaction, {
          reference: transfer.reference,
          paymentId: result.paymentId,
          amount: transfer.amount,
          content: transfer.content,
          status: result.status,
          note: result.note,
          rawPayload: transfer.rawPayload,
        });

        if (result.status !== TransactionStatus.MATCHED) return null;
        return this.markPaid(manager, result.paymentId!);
      });

      if (paidOrderId) await this.orderMail.sendPaid(paidOrderId);
    } catch (error) {
      // Trùng reference nghĩa là đã xử lý rồi: coi như thành công
      // để SePay không gửi lại nữa
      if (isDuplicateError(error)) return;
      throw error;
    }
  }

  // Quyết định giao dịch này là gì. Không chắc chắn thì để admin xem lại
  private async matchPayment(
    manager: EntityManager,
    transfer: Transfer,
  ): Promise<MatchResult> {
    const needReview = (note: string, paymentId: string | null = null) => ({
      status: TransactionStatus.REVIEW_REQUIRED,
      paymentId,
      note,
    });

    if (!transfer.isIncoming) {
      return {
        status: TransactionStatus.IGNORED,
        paymentId: null,
        note: 'Tiền ra',
      };
    }

    // Bước 1: Tìm mã đơn trong nội dung chuyển khoản
    const code = findPaymentCode(transfer.content);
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
    if (transfer.amount !== payment.amount) {
      return needReview(
        `Nhận ${transfer.amount}, cần ${payment.amount}`,
        payment.id,
      );
    }

    return {
      status: TransactionStatus.MATCHED,
      paymentId: payment.id,
      note: '',
    };
  }

  // Trả về id của đơn vừa được trả tiền
  private async markPaid(
    manager: EntityManager,
    paymentId: string,
  ): Promise<string> {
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
    return payment.orderId;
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

  private toDto(payment: Payment, order: Order): PaymentResponseDto {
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
        payBefore: getPaymentDeadline(order.placedAt),
        qrUrl: `https://qr.sepay.vn/img?${params.toString()}`,
      },
      { excludeExtraneousValues: true },
    );
  }
}
