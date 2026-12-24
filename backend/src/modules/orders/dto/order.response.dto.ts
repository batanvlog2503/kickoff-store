// dto/order.response.dto.ts
import { Expose, Type } from 'class-transformer';
import { DesignLookDto } from '../../custom-designs/dto/design.response.dto.js';
import { OrderStatus } from '../enums/order-status.enum.js';
import { PaymentMethod } from '../enums/payment-method.enum.js';
import { PaymentStatus } from '../enums/payment-status.enum.js';

export class OrderItemResponseDto {
  @Expose() id: string;
  @Expose() productVariantId: string | null;
  @Expose() productName: string;
  @Expose() sku: string | null;
  @Expose() size: string | null;
  @Expose() versionType: string | null;
  @Expose() customName: string | null;
  @Expose() customNumber: string | null;

  @Expose()
  @Type(() => DesignLookDto)
  design: DesignLookDto | null;

  @Expose() unitPrice: number;
  @Expose() quantity: number;
  @Expose() lineTotal: number;
}

export class OrderUserDto {
  @Expose() id: string;
  @Expose() fullName: string;
  @Expose() email: string;
  @Expose() phone: string | null;
}

/** Dùng cho danh sách: không kèm items */
export class OrderSummaryResponseDto {
  @Expose() id: string;
  @Expose() orderCode: string;
  @Expose() status: OrderStatus;
  @Expose() paymentMethod: PaymentMethod;
  @Expose() paymentStatus: PaymentStatus;
  @Expose() recipientName: string;
  @Expose() recipientPhone: string;
  @Expose() subtotal: number;
  @Expose() discountAmount: number;
  @Expose() couponCode: string | null;
  @Expose() shippingFee: number;
  @Expose() totalAmount: number;
  @Expose() placedAt: Date;
  @Expose() updatedAt: Date;
}

export class OrderResponseDto extends OrderSummaryResponseDto {
  @Expose() shippingAddress: string;
  @Expose() customerNote: string | null;

  @Expose()
  @Type(() => OrderItemResponseDto)
  items: OrderItemResponseDto[];

  /** Chỉ có ở endpoint admin */
  @Expose()
  @Type(() => OrderUserDto)
  user?: OrderUserDto;
}

export class OrderListResponseDto {
  @Expose() page: number;
  @Expose() limit: number;
  @Expose() total: number;
  @Expose() totalPages: number;
  @Expose()
  @Type(() => OrderSummaryResponseDto)
  items: OrderSummaryResponseDto[];
}
