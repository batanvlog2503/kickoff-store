import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Order } from '../../entities/order.entity.js';
import { Payment } from '../../entities/payment.entity.js';
import { PaymentTransaction } from '../../entities/payment-transaction.entity.js';
import { PaymentsController } from './payments.controller.js';
import { PaymentsService } from './payments.service.js';
import { SepayApiService } from './sepay-api.service.js';
import { SepaySyncService } from './sepay-sync.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Payment, PaymentTransaction, Order])],
  controllers: [PaymentsController],
  providers: [PaymentsService, SepayApiService, SepaySyncService],
})
export class PaymentsModule {}
