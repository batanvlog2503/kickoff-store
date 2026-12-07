import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { plainToInstance } from 'class-transformer';
import { randomBytes } from 'node:crypto';
import {
  DataSource,
  EntityManager,
  FindOptionsWhere,
  In,
  Like,
  Repository,
} from 'typeorm';
import { Order } from '../../entities/order.entity.js';
import { OrderItem } from '../../entities/order-item.entity.js';
import { Cart } from '../../entities/cart.entity.js';
import { CartItem } from '../../entities/cart-item.entity.js';
import { ProductVariant } from '../../entities/product-variant.entity.js';
import { UserAddress } from '../../entities/user-address.entity.js';
import { ProductStatus } from '../products/enums/product-status.enum.js';
import { isDuplicateError } from '../../common/utils/db-error.util.js';
import { OrderStatus } from './enums/order-status.enum.js';
import { PaymentMethod } from './enums/payment-method.enum.js';
import { PaymentStatus } from './enums/payment-status.enum.js';
import { CreateOrderDto } from './dto/create-order.dto.js';
import { QueryOrdersDto } from './dto/query-orders.dto.js';
import {
  OrderListResponseDto,
  OrderResponseDto,
} from './dto/order.response.dto.js';

const SHIPPING_FEE = 30_000;
const FREE_SHIPPING_FROM = 1_000_000;

const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  [OrderStatus.PENDING]: [OrderStatus.CONFIRMED, OrderStatus.CANCELLED],
  [OrderStatus.CONFIRMED]: [OrderStatus.PROCESSING, OrderStatus.CANCELLED],
  [OrderStatus.PROCESSING]: [OrderStatus.SHIPPED, OrderStatus.CANCELLED],
  [OrderStatus.SHIPPED]: [OrderStatus.DELIVERED, OrderStatus.RETURNED],
  [OrderStatus.DELIVERED]: [OrderStatus.RETURNED],
  [OrderStatus.CANCELLED]: [],
  [OrderStatus.RETURNED]: [],
};

const ALLOWED_PAYMENT_TRANSITIONS: Record<PaymentStatus, PaymentStatus[]> = {
  [PaymentStatus.UNPAID]: [PaymentStatus.PAID],
  [PaymentStatus.PENDING]: [PaymentStatus.PAID, PaymentStatus.UNPAID],
  [PaymentStatus.PAID]: [PaymentStatus.REFUNDED],
  [PaymentStatus.REFUNDED]: [],
};

const round2 = (n: number) => Math.round(n * 100) / 100;

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order) private readonly orderRepo: Repository<Order>,
    @InjectRepository(UserAddress)
    private readonly addressRepo: Repository<UserAddress>,
    private readonly dataSource: DataSource,
  ) {}

  // ---------- helpers ----------

  private genOrderCode(): string {
    const d = new Date();
    const ymd =
      String(d.getFullYear()).slice(2) +
      String(d.getMonth() + 1).padStart(2, '0') +
      String(d.getDate()).padStart(2, '0');
    return `KO${ymd}${randomBytes(3).toString('hex').toUpperCase()}`;
  }

  private async getDetail(
    id: string,
    opts: { userId?: string; withUser?: boolean } = {},
  ): Promise<OrderResponseDto> {
    const order = await this.orderRepo.findOne({
      where: { id, ...(opts.userId ? { userId: opts.userId } : {}) },
      relations: { items: true, ...(opts.withUser ? { user: true } : {}) },
      order: { items: { id: 'ASC' } },
    });
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');
    return plainToInstance(OrderResponseDto, order, {
      excludeExtraneousValues: true,
    });
  }

  private async paginate(
    q: QueryOrdersDto,
    userId?: string,
  ): Promise<OrderListResponseDto> {
    const common: FindOptionsWhere<Order> = {
      ...(userId ? { userId } : {}),
      ...(q.status ? { status: q.status } : {}),
      ...(q.paymentStatus ? { paymentStatus: q.paymentStatus } : {}),
    };
    const kw = q.keyword?.trim();
    const where: FindOptionsWhere<Order> | FindOptionsWhere<Order>[] = kw
      ? [
          { ...common, orderCode: Like(`%${kw}%`) },
          { ...common, recipientPhone: Like(`%${kw}%`) },
        ]
      : common;

    const [rows, total] = await this.orderRepo.findAndCount({
      where,
      order: { placedAt: 'DESC', id: 'DESC' },
      skip: (q.page - 1) * q.limit,
      take: q.limit,
    });

    return plainToInstance(
      OrderListResponseDto,
      {
        items: rows,
        page: q.page,
        limit: q.limit,
        total,
        totalPages: Math.ceil(total / q.limit),
      },
      { excludeExtraneousValues: true },
    );
  }

  /** Hoàn kho cho mọi dòng còn gắn với variant. Chỉ gọi trong transaction đã khóa đơn. */
  private async restock(manager: EntityManager, orderId: string) {
    const items = await manager.find(OrderItem, {
      where: { orderId },
      order: { productVariantId: 'ASC' },
    });
    for (const i of items) {
      if (!i.productVariantId) continue; // variant đã bị xóa
      await manager
        .createQueryBuilder()
        .update(ProductVariant)
        .set({ stockQuantity: () => `stock_quantity + ${Number(i.quantity)}` })
        .where('id = :id', { id: i.productVariantId })
        .execute();
    }
  }

  // ---------- checkout ----------

  async create(userId: string, dto: CreateOrderDto): Promise<OrderResponseDto> {
    const address = await this.addressRepo.findOne({
      where: { id: dto.addressId, userId },
    });
    if (!address)
      throw new NotFoundException('Không tìm thấy địa chỉ giao hàng');

    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const id = await this.dataSource.transaction((manager) =>
          this.place(manager, userId, dto, address),
        );
        return await this.getDetail(id, { userId });
      } catch (error) {
        if (attempt < 2 && isDuplicateError(error)) continue; // trùng order_code, sinh mã khác
        throw error;
      }
    }
    throw new ConflictException('Không thể tạo mã đơn hàng, vui lòng thử lại');
  }

  private async place(
    manager: EntityManager,
    userId: string,
    dto: CreateOrderDto,
    address: UserAddress,
  ): Promise<string> {
    // Khóa giỏ: hai lần checkout song song của cùng user sẽ xếp hàng
    const cart = await manager.findOne(Cart, {
      where: { userId },
      lock: { mode: 'pessimistic_write' },
    });
    if (!cart) throw new BadRequestException('Giỏ hàng trống');

    const cartItems = await manager.find(CartItem, {
      where: { cartId: cart.id },
      relations: { productVariant: { product: true } },
    });
    if (cartItems.length === 0) throw new BadRequestException('Giỏ hàng trống');

    // Cố định thứ tự xử lý variant để tránh deadlock giữa các đơn
    cartItems.sort((a, b) => {
      const x = BigInt(a.productVariantId);
      const y = BigInt(b.productVariantId);
      return x < y ? -1 : x > y ? 1 : 0;
    });

    // 1. Kiểm tra toàn bộ dòng, gom hết lỗi
    const problems: string[] = [];
    for (const ci of cartItems) {
      const v = ci.productVariant;
      const label = `${v.product.name} (${v.size})`;
      if (!v.isActive || v.product.status !== ProductStatus.ACTIVE) {
        problems.push(`${label}: không còn được bán`);
      } else if (ci.quantity > v.stockQuantity) {
        problems.push(`${label}: chỉ còn ${v.stockQuantity} sản phẩm`);
      }
    }
    if (problems.length > 0) {
      throw new ConflictException(
        `Giỏ hàng có sản phẩm không hợp lệ: ${problems.join('; ')}`,
      );
    }

    // 2. Trừ kho nguyên tử (chặn cả trường hợp kho vừa bị đơn khác lấy mất)
    for (const ci of cartItems) {
      const result = await manager
        .createQueryBuilder()
        .update(ProductVariant)
        .set({ stockQuantity: () => `stock_quantity - ${Number(ci.quantity)}` })
        .where('id = :id AND stock_quantity >= :qty', {
          id: ci.productVariantId,
          qty: ci.quantity,
        })
        .execute();
      if (result.affected === 0) {
        const v = ci.productVariant;
        throw new ConflictException(
          `${v.product.name} (${v.size}) vừa hết hàng, vui lòng kiểm tra lại giỏ`,
        );
      }
    }

    // 3. Tính tiền theo giá hiện tại của variant
    const lines = cartItems.map((ci) => {
      const unitPrice = ci.productVariant.price;
      return { ci, unitPrice, lineTotal: round2(unitPrice * ci.quantity) };
    });
    const subtotal = round2(lines.reduce((s, l) => s + l.lineTotal, 0));
    const discountAmount = 0;
    const shippingFee = subtotal >= FREE_SHIPPING_FROM ? 0 : SHIPPING_FEE;
    const totalAmount = round2(subtotal - discountAmount + shippingFee);

    const method = dto.paymentMethod ?? PaymentMethod.COD;
    const shippingAddress = [
      address.addressLine,
      address.ward,
      address.district,
      address.province,
    ]
      .filter(Boolean)
      .join(', ');

    // 4. Tạo đơn và các dòng
    const order = await manager.save(
      manager.create(Order, {
        orderCode: this.genOrderCode(),
        userId,
        status: OrderStatus.PENDING,
        paymentMethod: method,
        paymentStatus:
          method === PaymentMethod.COD
            ? PaymentStatus.UNPAID
            : PaymentStatus.PENDING,
        recipientName: address.recipientName,
        recipientPhone: address.phone,
        shippingAddress,
        subtotal,
        discountAmount,
        shippingFee,
        totalAmount,
        customerNote: dto.customerNote?.trim() || null,
      }),
    );

    await manager.insert(
      OrderItem,
      lines.map(({ ci, unitPrice, lineTotal }) => ({
        orderId: order.id,
        productVariantId: ci.productVariantId,
        productName: ci.productVariant.product.name,
        sku: ci.productVariant.sku,
        size: ci.productVariant.size,
        versionType: ci.productVariant.versionType,
        customName: ci.customName,
        customNumber: ci.customNumber,
        unitPrice,
        quantity: ci.quantity,
        lineTotal,
      })),
    );

    // 5. Xóa giỏ
    await manager.delete(CartItem, { cartId: cart.id });

    return order.id;
  }

  // ---------- khách hàng ----------

  findMine(userId: string, q: QueryOrdersDto) {
    return this.paginate(q, userId);
  }

  findMineById(userId: string, id: string) {
    return this.getDetail(id, { userId });
  }

  async cancelMine(userId: string, id: string) {
    await this.changeStatus(id, OrderStatus.CANCELLED, {
      userId,
      byCustomer: true,
    });
    return this.getDetail(id, { userId });
  }

  // ---------- admin ----------

  findAll(q: QueryOrdersDto) {
    return this.paginate(q);
  }

  findByIdAdmin(id: string) {
    return this.getDetail(id, { withUser: true });
  }

  async updateStatus(id: string, next: OrderStatus) {
    await this.changeStatus(id, next);
    return this.getDetail(id, { withUser: true });
  }

  async updatePaymentStatus(id: string, next: PaymentStatus) {
    await this.dataSource.transaction(async (manager) => {
      const order = await manager.findOne(Order, {
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');

      if (!ALLOWED_PAYMENT_TRANSITIONS[order.paymentStatus].includes(next)) {
        throw new BadRequestException(
          `Không thể chuyển thanh toán từ ${order.paymentStatus} sang ${next}`,
        );
      }
      if (
        next === PaymentStatus.PAID &&
        (order.status === OrderStatus.CANCELLED ||
          order.status === OrderStatus.RETURNED)
      ) {
        throw new BadRequestException(
          'Đơn đã hủy hoặc hoàn trả, không thể đánh dấu đã thanh toán',
        );
      }
      await manager.update(Order, { id }, { paymentStatus: next });
    });
    return this.getDetail(id, { withUser: true });
  }

  // ---------- đổi trạng thái (dùng chung) ----------

  private async changeStatus(
    id: string,
    next: OrderStatus,
    opts: { userId?: string; byCustomer?: boolean } = {},
  ) {
    await this.dataSource.transaction(async (manager) => {
      // Khóa dòng đơn: hai request đổi trạng thái song song sẽ xếp hàng, không hoàn kho hai lần
      const order = await manager.findOne(Order, {
        where: { id, ...(opts.userId ? { userId: opts.userId } : {}) },
        lock: { mode: 'pessimistic_write' },
      });
      if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');

      if (opts.byCustomer) {
        if (order.status !== OrderStatus.PENDING) {
          throw new BadRequestException(
            'Chỉ hủy được đơn đang chờ xác nhận, vui lòng liên hệ cửa hàng',
          );
        }
        if (order.paymentStatus === PaymentStatus.PAID) {
          throw new BadRequestException(
            'Đơn đã thanh toán, vui lòng liên hệ cửa hàng để được hoàn tiền',
          );
        }
      }

      if (!ALLOWED_TRANSITIONS[order.status].includes(next)) {
        throw new BadRequestException(
          `Không thể chuyển đơn từ ${order.status} sang ${next}`,
        );
      }
      if (
        next === OrderStatus.PROCESSING &&
        order.paymentMethod !== PaymentMethod.COD &&
        order.paymentStatus !== PaymentStatus.PAID
      ) {
        throw new BadRequestException(
          'Đơn chuyển khoản/online cần được thanh toán trước khi xử lý',
        );
      }

      const patch: Partial<Pick<Order, 'status' | 'paymentStatus'>> = {
        status: next,
      };
      if (
        next === OrderStatus.DELIVERED &&
        order.paymentMethod === PaymentMethod.COD &&
        order.paymentStatus !== PaymentStatus.PAID
      ) {
        patch.paymentStatus = PaymentStatus.PAID; // COD thu tiền khi giao
      }
      if (next === OrderStatus.CANCELLED || next === OrderStatus.RETURNED) {
        await this.restock(manager, id);
      }
      await manager.update(Order, { id }, patch);
    });
  }
}
