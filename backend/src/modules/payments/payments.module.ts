import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Order } from '../../entities/order.entity.js';
import { Payment } from '../../entities/payment.entity.js';
import { PaymentTransaction } from '../../entities/payment-transaction.entity.js';
import { PaymentsController } from './payments.controller.js';
import { PaymentsService } from './payments.service.js';
import { SepayApiService } from './sepay-api.service.js';
import { SepaySyncService } from './sepay-sync.service.js';
import { UnpaidOrdersService } from './unpaid-orders.service.js';
import { OrdersModule } from '../orders/orders.module.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Payment, PaymentTransaction, Order]),
    OrdersModule, // để hủy đơn quá hạn trả tiền
  ],
  controllers: [PaymentsController],
  providers: [
    PaymentsService,
    SepayApiService,
    SepaySyncService,
    UnpaidOrdersService,
  ],
})
export class PaymentsModule {}
