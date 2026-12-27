import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Order } from '../../entities/order.entity.js';
import type { IOrderMail, OrderMailKind } from '../mail/order-mail.template.js';
import { getPaymentDeadline } from '../payments/payment-deadline.js';
import { QueueService } from '../queue/queue.service.js';
import { PaymentMethod } from './enums/payment-method.enum.js';
import { PaymentStatus } from './enums/payment-status.enum.js';

// Báo khách qua email khi đơn hàng có chuyện mới.
// Luôn gọi SAU khi transaction đã xong: nếu gọi ở trong mà transaction bị hoàn tác
// thì khách nhận thư về một đơn không tồn tại
@Injectable()
export class OrderMailService {
  private readonly logger = new Logger(OrderMailService.name);

  constructor(
    @InjectRepository(Order) private readonly orderRepo: Repository<Order>,
    private readonly queueService: QueueService,
  ) {}

  sendPlaced(orderId: string): Promise<void> {
    return this.send(orderId, 'PLACED', getPlacedMessage);
  }

  sendPaid(orderId: string): Promise<void> {
    return this.send(
      orderId,
      'PAID',
      () => 'Chúng tôi đã nhận được tiền và sẽ chuẩn bị hàng cho bạn.',
    );
  }

  sendCancelled(orderId: string, reason: string): Promise<void> {
    return this.send(orderId, 'CANCELLED', (order) =>
      order.paymentStatus === PaymentStatus.PAID
        ? `${reason} Bạn đã trả tiền đơn này, vui lòng liên hệ cửa hàng để được hoàn tiền.`
        : reason,
    );
  }

  // Lỗi thì chỉ ghi log: không gửi được thư không có nghĩa là đặt hàng thất bại
  private async send(
    orderId: string,
    kind: OrderMailKind,
    getMessage: (order: Order) => string,
  ): Promise<void> {
    try {
      const order = await this.orderRepo.findOneOrFail({
        where: { id: orderId },
        relations: { items: true, user: true },
      });

      const mail: IOrderMail = {
        kind,
        email: order.user.email,
        orderId: order.id,
        orderCode: order.orderCode,
        recipientName: order.recipientName,
        shippingAddress: order.shippingAddress,
        items: order.items.map((item) => ({
          name: item.productName,
          size: item.size ?? '',
          quantity: item.quantity,
          lineTotal: item.lineTotal,
        })),
        discountAmount: order.discountAmount,
        shippingFee: order.shippingFee,
        totalAmount: order.totalAmount,
        message: getMessage(order),
      };
      await this.queueService.sendMail('send-order-mail', mail);
    } catch (error) {
      this.logger.error(
        `Không gửi được thư ${kind} của đơn ${orderId}: ${error instanceof Error ? error.message : 'Không rõ'}`,
      );
    }
  }
}

function getPlacedMessage(order: Order): string {
  if (order.paymentMethod === PaymentMethod.COD) {
    return 'Đơn của bạn đã được ghi nhận. Bạn trả tiền khi nhận hàng.';
  }
  const deadline = getPaymentDeadline(order.placedAt).toLocaleString('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    dateStyle: 'short',
    timeStyle: 'short',
  });
  return `Đơn của bạn đang chờ chuyển khoản. Hãy mở đơn để lấy mã QR và chuyển trước ${deadline}, quá giờ này đơn sẽ tự hủy.`;
}
