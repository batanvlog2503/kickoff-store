import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OrdersService } from './orders.service.js';
import { OrderMailService } from './order-mail.service.js';
import { OrdersController } from './orders.controller.js';
import { Order } from '../../entities/order.entity.js';
import { OrderItem } from '../../entities/order-item.entity.js';
import { Cart } from '../../entities/cart.entity.js';
import { CartItem } from '../../entities/cart-item.entity.js';
import { ProductVariant } from '../../entities/product-variant.entity.js';
import { QueueModule } from '../queue/queue.module.js';
import { CouponsModule } from '../coupons/coupons.module.js';
import { UserAddress } from '../../entities/user-address.entity.js';

// order và order_items nằm chung một module: dòng đơn chỉ có nghĩa khi gắn với đơn,
// và tạo/hủy đơn phải xử lý cả hai trong cùng một transaction
@Module({
  imports: [
    TypeOrmModule.forFeature([
      Order,
      OrderItem,
      Cart,
      CartItem,
      ProductVariant,
      UserAddress,
    ]),
    CouponsModule,
    QueueModule, // để gửi thư về đơn hàng
  ],
  controllers: [OrdersController],
  providers: [OrdersService, OrderMailService],
  exports: [OrdersService, OrderMailService], // payments cần để hủy đơn và báo đã nhận tiền
})
export class OrdersModule {}
