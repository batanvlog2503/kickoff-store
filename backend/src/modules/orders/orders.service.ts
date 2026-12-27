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
  FindOptionsRelations,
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
import { getPageMeta, getPageParams } from '../../common/utils/pagination.js';
import { OrderStatus } from './enums/order-status.enum.js';
import { PaymentMethod } from './enums/payment-method.enum.js';
import { PaymentStatus } from './enums/payment-status.enum.js';
import { CustomDesign } from '../../entities/custom-design.entity.js';
import { OrderMailService } from './order-mail.service.js';
import { CouponsService } from '../coupons/coupons.service.js';
import { DesignLookDto } from '../custom-designs/dto/design.response.dto.js';
import { ALLOWED_TRANSITIONS } from './transitions/order-status.transitions.js';
import { ALLOWED_PAYMENT_TRANSITIONS } from './transitions/payment-status.transitions.js';
import { CreateOrderDto } from './dto/create-order.dto.js';
import { QueryOrdersDto } from './dto/query-orders.dto.js';
import {
  OrderItemResponseDto,
  OrderListResponseDto,
  OrderResponseDto,
} from './dto/order.response.dto.js';

const SHIPPING_FEE = 30_000; // phí ship 30.000đ
const FREE_SHIPPING_FROM = 1_000_000; // đơn từ 1.000.000đ thì miễn phí ship
const MAX_CODE_RETRY = 3; // số lần thử lại khi sinh trùng mã đơn

// Làm tròn tiền đến 2 chữ số thập phân
const round2 = (n: number) => Math.round(n * 100) / 100;

// Một dòng trong giỏ cùng với giá và thành tiền đã tính, dùng khi tạo đơn
type PricedLine = {
  // cartItem cùng với giá sản phẩm
  cartItem: CartItem;
  unitPrice: number;
  lineTotal: number;
};

// Phần của thiết kế riêng được chép vào order_items
type DesignSnapshot = Pick<OrderItem, 'customName' | 'customNumber'> & {
  design: DesignLookDto;
};

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order) private readonly orderRepo: Repository<Order>,
    @InjectRepository(OrderItem)
    private readonly orderItemRepo: Repository<OrderItem>,
    @InjectRepository(UserAddress)
    private readonly addressRepo: Repository<UserAddress>,
    private readonly dataSource: DataSource,
    private readonly couponsService: CouponsService,
    private readonly orderMail: OrderMailService,
  ) {}

  // =====================================================================
  // 1. ĐẶT HÀNG (checkout)
  //    Toàn bộ chạy trong 1 transaction: lỗi ở bước nào thì rollback hết,
  //    kho và giỏ hàng giữ nguyên như trước khi đặt.
  // =====================================================================

  async create(
    userId: string,
    dto: CreateOrderDto,
    idempotencyKey: string | null = null,
  ): Promise<OrderResponseDto> {
    // Địa chỉ phải là của chính user này (lọc theo userId để không dùng được địa chỉ người khác)
    const address = await this.addressRepo.findOne({
      where: { id: dto.addressId, userId }, // tìm thông qua addressId và userId
    });

    // ddiajj chỉ phải của chính user này
    if (!address) {
      throw new NotFoundException('Không tìm thấy địa chỉ giao hàng');
    }

    // Mã đơn sinh ngẫu nhiên nên có xác suất rất nhỏ bị trùng (UNIQUE).
    // Nếu trùng thì cả transaction rollback, ta thử lại với mã mới.
    // Trùng idempotency key cũng vào đây: lần thử lại sẽ tìm thấy đơn cũ ở bước 0.
    for (let attempt = 1; attempt <= MAX_CODE_RETRY; attempt++) {
      try {
        const { orderId, isNew } = await this.dataSource.transaction(
          (manager) =>
            this.placeOrder(manager, userId, dto, address, idempotencyKey),
        );
        // Gửi lại cùng một lần đặt thì nhận đơn cũ, không gửi thư lần nữa
        if (isNew) await this.orderMail.sendPlaced(orderId);
        return await this.getDetail(orderId, { userId });
      } catch (error) {
        const canRetry = isDuplicateError(error) && attempt < MAX_CODE_RETRY;
        if (!canRetry) {
          throw error;
        }
      }
    }
    // Không bao giờ tới đây (vòng lặp luôn return hoặc throw), chỉ để TypeScript hài lòng
    throw new ConflictException('Không thể tạo mã đơn hàng, vui lòng thử lại');
  }

  // Các bước đặt hàng, chạy trong transaction. Trả về id của đơn mới,
  // hoặc id của đơn cũ (isNew = false) nếu lần đặt này đã được xử lý rồi.
  private async placeOrder(
    // bao gồm 1 EntityManager, userId, createOrderDto, address
    manager: EntityManager,
    userId: string,
    dto: CreateOrderDto,
    address: UserAddress,
    idempotencyKey: string | null,
  ): Promise<{ orderId: string; isNew: boolean }> {
    // Bước 0: khóa giỏ, rồi xem lần đặt này đã thành đơn chưa.
    // Phải khóa TRƯỚC khi tìm: hai request giống nhau tới cùng lúc thì request sau
    // chờ request trước xong, nên chắc chắn thấy đơn vừa tạo
    const cart = await this.lockCart(manager, userId);
    if (idempotencyKey) {
      const oldOrder = await manager.findOne(Order, {
        select: { id: true },
        where: { userId, idempotencyKey },
      });
      if (oldOrder) return { orderId: oldOrder.id, isNew: false };
    }

    // Bước 1: lấy các dòng sẽ mua
    // (dto.cartItemIds có thì chỉ lấy các dòng được chọn, không có thì lấy cả giỏ)
    const cartItems = await this.loadCartItems(
      manager,
      cart.id,
      dto.cartItemIds,
    );

    // Bước 2: kiểm tra từng dòng còn bán được và đủ hàng không
    this.assertCartItemsValid(cartItems); // chỗ này có thể trả về problems

    // Bước 3: trừ kho
    await this.deductStock(manager, cartItems);

    // Bước 4: tính tiền theo giá hiện tại của variant
    const lines = this.priceLines(cartItems);
    //   return { cartItem, unitPrice, lineTotal }; // trả về mảng các cartItem đó cùng với giá ban đầu cùng với tổng

    // tổng số tiền của cartItem tôi lấy nhưng chưa
    const subtotal = round2(lines.reduce((sum, l) => sum + l.lineTotal, 0));

    // Bước 4b: có mã giảm giá thì kiểm tra, trừ lượt dùng và lấy số tiền giảm
    let couponCode: string | null = null;
    let discountAmount = 0;
    if (dto.couponCode?.trim()) {
      const coupon = await this.couponsService.use(
        manager,
        userId,
        dto.couponCode,
        subtotal,
      );
      couponCode = coupon.code;
      discountAmount = coupon.discountAmount;
    }

    // phí ship nếu tổng số tiền >= 1 tr thì = 0  thì là 30k
    const shippingFee = subtotal >= FREE_SHIPPING_FROM ? 0 : SHIPPING_FEE;
    const totalAmount = round2(subtotal - discountAmount + shippingFee);

    // totalAmount là số tiền thực giả
    // Bước 5: tạo đơn (bảng orders)
    const paymentMethod = dto.paymentMethod ?? PaymentMethod.COD;

    // COD: trả khi nhận hàng nên UNPAID. Còn lại: đang chờ khách chuyển tiền
    const paymentStatus =
      paymentMethod === PaymentMethod.COD
        ? PaymentStatus.UNPAID
        : PaymentStatus.PENDING;
    // nếu trả  tiền bnawfg code thì vẫn lf unpaid còn không thì là pending

    // 5a. create: chỉ dựng object Order trong bộ nhớ, CHƯA ghi vào database
    const newOrder = manager.create(Order, {
      orderCode: this.genOrderCode(),
      userId,
      idempotencyKey, // lưu cùng đơn: đặt lỗi thì mã cũng không bị giữ lại
      status: OrderStatus.PENDING,
      paymentMethod,
      paymentStatus,
      // Sao chép thông tin giao hàng vào đơn (snapshot)
      recipientName: address.recipientName,
      recipientPhone: address.phone,
      shippingAddress: this.formatAddress(address),
      subtotal,
      discountAmount,
      couponCode,
      shippingFee,
      totalAmount,
      customerNote: dto.customerNote?.trim() || null,
    });

    // 5b. save: ghi vào database. Xong thì newOrder có thêm id do PostgreSQL tự sinh
    const order = await manager.save(Order, newOrder);

    // Áo thiết kế riêng: lấy màu và họa tiết để chép vào đơn
    const designs = await this.getDesigns(manager, userId, cartItems);

    // tạo order trước thì mới có id để order_item fk tới
    // Bước 6: tạo các dòng sản phẩm của đơn (bảng order_items), sao chép tên/SKU/size/giá
    await manager.insert(
      OrderItem,
      lines.map(({ cartItem, unitPrice, lineTotal }) => ({
        orderId: order.id,
        productVariantId: cartItem.productVariantId,
        productName: cartItem.productVariant.product.name,
        sku: cartItem.productVariant.sku,
        size: cartItem.productVariant.size,
        versionType: cartItem.productVariant.versionType,
        // Giỏ dùng '' khi không in, đơn dùng NULL
        customName: cartItem.customName || null,
        customNumber: cartItem.customNumber || null,
        // Áo làm riêng: tên, số và mẫu áo lấy từ thiết kế, đè lên hai dòng trên
        ...designs.get(cartItem.customDesignId),
        unitPrice,
        quantity: cartItem.quantity,
        lineTotal,
      })),
    );

    const cartItemIdsRemove = cartItems.map((i) => i.id);
    // bỏ các cartItemIds đã mua thì xóa nó đi

    // Bước 7: xóa khỏi giỏ đúng những dòng vừa mua, các dòng không chọn vẫn còn nguyên
    await manager.delete(CartItem, { id: In(cartItemIdsRemove) });

    return { orderId: order.id, isNew: true };
  }

  // Bảng tra: từ id thiết kế ra màu và họa tiết của nó
  private async getDesigns(
    manager: EntityManager,
    userId: string,
    cartItems: CartItem[],
  ): Promise<Map<string, DesignSnapshot>> {
    const ids = cartItems
      .map((item) => item.customDesignId)
      .filter((id) => id !== '0');
    const result = new Map<string, DesignSnapshot>();
    if (ids.length === 0) return result;

    const designs = await manager.find(CustomDesign, {
      where: { id: In(ids), userId },
    });
    for (const design of designs) {
      result.set(design.id, {
        customName: design.customName || null,
        customNumber: design.customNumber || null,
        design: {
          pattern: design.pattern,
          bodyColor: design.bodyColor,
          accentColor: design.accentColor,
          sleeveColor: design.sleeveColor,
        },
      });
    }

    // Vừa bị xóa ở tab khác: không được bán áo mà không biết in gì
    if (ids.some((id) => !result.has(id))) {
      throw new ConflictException(
        'Thiết kế trong giỏ không còn, vui lòng kiểm tra lại giỏ',
      );
    }
    return result;
  }

  // Lấy giỏ của user và khóa lại tới hết transaction.
  // Hai lần checkout cùng lúc của một user sẽ phải xếp hàng.
  private async lockCart(
    manager: EntityManager,
    userId: string,
  ): Promise<Cart> {
    // có userId thì lấy cart
    const cart = await manager.findOne(Cart, {
      where: { userId },
      lock: { mode: 'pessimistic_write' }, // khóa
    });
    if (!cart) throw new BadRequestException('Giỏ hàng trống');
    return cart;
  }

  // lấy các cartItems cho phần trên tạo Order(createOrder)
  // selectedIds: id các dòng giỏ muốn mua. Bỏ trống là mua cả giỏ.
  private async loadCartItems(
    manager: EntityManager,
    cartId: string,
    selectedIds?: string[],
  ): Promise<CartItem[]> {
    // Luôn lọc theo cartId để không ai chọn được dòng của giỏ người khác
    const where: FindOptionsWhere<CartItem> = { cartId };
    if (selectedIds) {
      where.id = In(selectedIds); // chọn các cartItem có trong selectdedId
    }
    const cartItems = await manager.find(CartItem, {
      where,
      relations: { productVariant: { product: true } },
    });
    if (cartItems.length === 0) {
      throw new BadRequestException('Giỏ hàng trống');
    }

    // Có chọn dòng mà tìm được ít hơn số id gửi lên: có id sai hoặc không thuộc giỏ này
    if (selectedIds && cartItems.length !== selectedIds.length) {
      throw new BadRequestException(
        'Có sản phẩm được chọn không còn trong giỏ hàng',
      );
    }

    // Luôn xử lý variant theo thứ tự id tăng dần. Nếu hai đơn cùng khóa các
    // variant theo thứ tự khác nhau thì dễ bị deadlock.
    //
    // sort() cần một hàm so sánh hai phần tử a và b, trả về:
    //   số âm  -> a đứng trước b
    //   số dương -> a đứng sau b
    //   0      -> bằng nhau, giữ nguyên
    // id từ nhỏ tới lớn
    // cartItem.id chỉ có nghĩa trong giỏ của từng người, mỗi giỏ một dãy khác nhau.
    //  productVariantId thì là con số chung cho mọi giỏ,
    //  nên mọi đơn mới sắp xếp theo cùng một chuẩn.
    cartItems.sort((a, b) => {
      // id là chuỗi (bigint). Phải đổi sang BigInt vì so sánh chuỗi sẽ sai:
      // "10" < "9" là true (so từng ký tự), trong khi 10 > 9 mới đúng.
      const idA = BigInt(a.productVariantId);
      const idB = BigInt(b.productVariantId);

      if (idA < idB) return -1; // id nhỏ hơn thì lên trước
      if (idA > idB) return 1; // id lớn hơn thì xuống sau
      return 0; // bằng nhau
    });

    return cartItems;
  }

  // Kiểm tra cả giỏ, gom hết lỗi lại báo một lần để khách biết sửa những dòng nào
  private assertCartItemsValid(cartItems: CartItem[]) {
    const problems: string[] = [];

    for (const item of cartItems) {
      const variant = item.productVariant;
      const label = `${variant.product.name} (${variant.size})`;

      const stillOnSale =
        variant.isActive && variant.product.status === ProductStatus.ACTIVE;

      if (!stillOnSale) {
        // nếu không còn bán
        problems.push(`${label}: không còn được bán`);
      } else if (item.quantity > variant.stockQuantity) {
        // số lượng mua nhiều hơn kho
        problems.push(`${label}: chỉ còn ${variant.stockQuantity} sản phẩm`);
      }
    }

    if (problems.length > 0) {
      throw new ConflictException(
        `Giỏ hàng có sản phẩm không hợp lệ: ${problems.join('; ')}`,
      );
    }
  }

  // Trừ kho bằng 1 câu UPDATE duy nhất kèm điều kiện "kho còn đủ".
  // Không đọc rồi ghi, nên kể cả khi có đơn khác vừa lấy mất hàng thì kho cũng không bị âm.
  private async deductStock(manager: EntityManager, cartItems: CartItem[]) {
    for (const item of cartItems) {
      // tạo createQueryBuilder của Productvariant trừ đi stock
      const result = await manager
        .createQueryBuilder()
        .update(ProductVariant)
        .set({
          stockQuantity: () => `stock_quantity - ${Number(item.quantity)}`,
        })
        .where('id = :id AND stock_quantity >= :qty', {
          id: item.productVariantId,
          qty: item.quantity,
        })
        .execute();

      // affected = 0 nghĩa là không có dòng nào thỏa điều kiện: kho không còn đủ
      if (result.affected === 0) {
        const variant = item.productVariant;
        throw new ConflictException(
          `${variant.product.name} (${variant.size}) vừa hết hàng, vui lòng kiểm tra lại giỏ`,
        );
      }
      // không có thay đổi nghĩa là không có đủ số lượng
    }
  }

  // Tính đơn giá và thành tiền cho từng dòng (giá lấy từ variant, giỏ không lưu giá)
  private priceLines(cartItems: CartItem[]): PricedLine[] {
    return cartItems.map((cartItem) => {
      const unitPrice = cartItem.productVariant.price;
      const lineTotal = round2(unitPrice * cartItem.quantity);
      return { cartItem, unitPrice, lineTotal };
    });
  }

  // Ghép địa chỉ thành một chuỗi: "số nhà, phường, quận, tỉnh"
  // ghép các bộ phận trong address vào với nhau join (,  )
  private formatAddress(address: UserAddress): string {
    return [
      address.addressLine,
      address.ward,
      address.district,
      address.province,
    ]
      .filter(Boolean) // bỏ phần nào trống
      .join(', ');
  }

  // Mã đơn dạng KO + yymmdd + 6 ký tự ngẫu nhiên. Ví dụ: KO261207A3F91C
  private genOrderCode(): string {
    const now = new Date();
    const yy = String(now.getFullYear()).slice(2);
    const mm = String(now.getMonth() + 1).padStart(2, '0'); // tháng JS đếm từ 0
    const dd = String(now.getDate()).padStart(2, '0');
    const random = randomBytes(3).toString('hex').toUpperCase();
    return `KO${yy}${mm}${dd}${random}`;
  }

  // =====================================================================
  // 2. KHÁCH HÀNG
  // =====================================================================

  // Danh sách đơn của mình trả về Orders[]
  findMine(userId: string, query: QueryOrdersDto) {
    return this.paginate(query, userId);
  }

  // Chi tiết một đơn của mình (đơn người khác thì báo 404)
  findMineById(userId: string, id: string) {
    return this.getDetail(id, { userId });
  }

  // Khách tự hủy đơn
  async cancelMine(userId: string, id: string) {
    await this.changeStatus(id, OrderStatus.CANCELLED, {
      userId,
      mustBeUnpaid: true,
      cancelReason: 'Bạn đã hủy đơn hàng này.',
    });
    return this.getDetail(id, { userId });
  }

  // Hệ thống tự hủy đơn quá hạn trả tiền (payments/unpaid-orders.service.ts).
  // Tiền vào đúng lúc này thì đơn đã PAID và hàm báo lỗi, không hủy
  async cancelUnpaid(id: string): Promise<void> {
    await this.changeStatus(id, OrderStatus.CANCELLED, {
      mustBeUnpaid: true,
      cancelReason: 'Đơn đã tự hủy vì quá hạn mà chưa nhận được tiền.',
    });
  }

  // Các dòng sản phẩm (order_items) của một đơn.
  // Truyền userId thì chỉ xem được đơn của chính mình, bỏ trống là admin.
  // tìm OrderItems của order này
  async findItems(
    orderId: string,
    userId?: string,
  ): Promise<OrderItemResponseDto[]> {
    // Bước 1: kiểm tra đơn có tồn tại (và thuộc về user) trước,
    // để không lộ các dòng sản phẩm của đơn người khác

    // Điều kiện tìm: luôn có id đơn
    const where: FindOptionsWhere<Order> = { id: orderId };
    // Có userId (khách) thì thêm điều kiện "đơn phải của user này". Admin không truyền thì bỏ qua.
    if (userId) {
      where.userId = userId;
    }

    // exists chỉ hỏi "có hay không" (true/false), không tải dữ liệu đơn về
    const orderExists = await this.orderRepo.exists({ where });

    // check xem order tồn tại không đã thì mới có orderId để dùng cho OrderItems
    if (!orderExists) {
      throw new NotFoundException('Không tìm thấy đơn hàng');
    }

    // Bước 2: lấy các dòng sản phẩm của đơn, xếp theo thứ tự tạo
    const items = await this.orderItemRepo.find({
      where: { orderId },
      order: { id: 'ASC' },
    });
    return plainToInstance(OrderItemResponseDto, items, {
      excludeExtraneousValues: true,
    });
  }

  // =====================================================================
  // 3. ADMIN
  // =====================================================================

  // Danh sách tất cả đơn
  findAll(query: QueryOrdersDto) {
    return this.paginate(query);
  }

  // Chi tiết một đơn bất kỳ, kèm thông tin người đặt
  findByIdAdmin(id: string) {
    return this.getDetail(id, { withUser: true });
  }

  // Đổi trạng thái đơn
  async updateStatus(id: string, next: OrderStatus) {
    await this.changeStatus(id, next);
    return this.getDetail(id, { withUser: true });
  }

  // Đổi trạng thái thanh toán
  async updatePaymentStatus(id: string, next: PaymentStatus) {
    await this.dataSource.transaction(async (manager) => {
      const order = await this.lockOrder(manager, id);

      // Chỉ cho đi theo các bước đã định nghĩa (ví dụ REFUNDED không quay lại PAID được)
      const allowed = ALLOWED_PAYMENT_TRANSITIONS[order.paymentStatus];
      if (!allowed.includes(next)) {
        throw new BadRequestException(
          `Không thể chuyển thanh toán từ ${order.paymentStatus} sang ${next}`,
        );
      }

      // Đơn đã hủy hoặc hoàn trả thì không có chuyện "đã thanh toán"
      const orderIsClosed =
        order.status === OrderStatus.CANCELLED ||
        order.status === OrderStatus.RETURNED;
      // đơn đã hủy và hoàn trả mà muốn trả tiền thì báo lỗi
      if (next === PaymentStatus.PAID && orderIsClosed) {
        throw new BadRequestException(
          'Đơn đã hủy hoặc hoàn trả, không thể đánh dấu đã thanh toán',
        );
      }

      await manager.update(Order, { id }, { paymentStatus: next });
    });

    if (next === PaymentStatus.PAID) await this.orderMail.sendPaid(id);

    return this.getDetail(id, { withUser: true });
  }

  // =====================================================================
  // 4. ĐỔI TRẠNG THÁI ĐƠN (dùng chung cho khách hủy và admin đổi)
  // =====================================================================

  private async changeStatus(
    id: string,
    next: OrderStatus,
    options: {
      userId?: string;
      mustBeUnpaid?: boolean;
      cancelReason?: string; // ghi trong thư báo hủy
    } = {},
  ) {
    await this.dataSource.transaction(async (manager) => {
      // Khóa dòng đơn: hai request cùng lúc sẽ xếp hàng, tránh hoàn kho hai lần
      const order = await this.lockOrder(manager, id, options.userId);

      // Khách tự hủy, hoặc hệ thống hủy đơn quá hạn:
      // chỉ được khi đơn chưa xác nhận và chưa trả tiền
      if (options.mustBeUnpaid) {
        if (order.status !== OrderStatus.PENDING) {
          // chỉ cho hủy đơn đang chờ xác nhận nghĩa là đơn đang pending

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

      // Chỉ cho đi theo các bước đã định nghĩa, không nhảy cóc

      if (!ALLOWED_TRANSITIONS[order.status].includes(next)) {
        throw new BadRequestException(
          `Không thể chuyển đơn từ ${order.status} sang ${next}`,
        );
      }

      // Đơn chuyển khoản/online phải trả tiền xong mới được xử lý
      const needsPaymentFirst =
        order.paymentMethod === PaymentMethod.BANK_TRANSFER &&
        order.paymentStatus !== PaymentStatus.PAID;

      // nếu trả tiền online qua bank và chưa trả
      // và chuyển sang P
      if (next === OrderStatus.CONFIRMED && needsPaymentFirst) {
        throw new BadRequestException(
          'Đơn chuyển khoản/online cần được thanh toán trước khi xử lý',
        );
      }

      // ----- Từ đây trở xuống: mọi kiểm tra đã qua, bắt đầu ghi thay đổi -----

      // Bước 1: các field sẽ ghi vào đơn. Mặc định chỉ đổi trạng thái đơn.
      // paymentStatus có dấu ? nghĩa là không bắt buộc: không có thì giữ nguyên giá trị cũ
      const fieldsToUpdate: {
        status: OrderStatus;
        paymentStatus?: PaymentStatus;
      } = { status: next };

      // Bước 2: COD thì giao thành công tức là shipper đã thu tiền,
      // nên tự đổi trạng thái thanh toán sang PAID cùng lúc.
      // nếu thanh toán bằng trả tiền
      const isCod = order.paymentMethod === PaymentMethod.COD;
      // nếu đã giao
      const isDelivered = next === OrderStatus.DELIVERED;
      // nếu chưa trả
      const notPaidYet = order.paymentStatus !== PaymentStatus.PAID;
      if (isCod && isDelivered && notPaidYet) {
        // đã giao tận tay thì chứng tỏ đã giao và lấy tiền
        fieldsToUpdate.paymentStatus = PaymentStatus.PAID;
      }

      // Bước 3: đơn bị hủy hoặc hoàn trả thì trả hàng về kho
      const isCancelledOrReturned =
        next === OrderStatus.CANCELLED || next === OrderStatus.RETURNED;
      // với đơn cần hoàn hay hủy thì hoàn lại stock restock
      if (isCancelledOrReturned) {
        await this.restock(manager, id);
      }
      // Hủy đơn thì khách được dùng lại mã. Hoàn trả thì không, vì đã mua rồi
      if (next === OrderStatus.CANCELLED && order.couponCode) {
        await this.couponsService.giveBack(manager, order.couponCode);
      }

      // Bước 4: ghi vào database (cùng transaction với bước 3, lỗi thì rollback cả hai)
      await manager.update(Order, { id }, fieldsToUpdate); // update trạng thái của Order thông qua id
    });

    // Transaction xong rồi mới báo khách
    if (next === OrderStatus.CANCELLED) {
      await this.orderMail.sendCancelled(
        id,
        options.cancelReason ?? 'Cửa hàng đã hủy đơn hàng này.',
      );
    }
  }

  // Lấy đơn và khóa dòng đó đến hết transaction. Truyền userId để chỉ tìm trong đơn của user.
  private async lockOrder(
    manager: EntityManager,
    id: string,
    userId?: string,
  ): Promise<Order> {
    // bản chất vẫn là order thông qua id và userId
    //nhưng thêm khóa lock mode
    const order = await manager.findOne(Order, {
      where: { id, ...(userId ? { userId } : {}) },
      lock: { mode: 'pessimistic_write' },
    });
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');
    return order;
  }

  // Cộng lại kho cho các dòng của đơn. Chỉ gọi trong transaction đã khóa đơn.
  private async restock(manager: EntityManager, orderId: string) {
    const items = await manager.find(OrderItem, {
      where: { orderId },
      order: { productVariantId: 'ASC' }, // thứ tự cố định để tránh deadlock
    });

    // các orderItem trong order
    for (const item of items) {
      // Variant đã bị xóa (SET NULL) thì không còn gì để hoàn
      if (!item.productVariantId) continue;

      await manager
        .createQueryBuilder()
        .update(ProductVariant)
        .set({
          stockQuantity: () => `stock_quantity + ${Number(item.quantity)}`,
        })
        .where('id = :id', { id: item.productVariantId })
        .execute();
    }
  }

  // =====================================================================
  // 5. ĐỌC DỮ LIỆU (dùng chung)
  // =====================================================================

  // Lấy một đơn kèm các dòng sản phẩm.
  // userId: chỉ lấy đơn của user đó. withUser: kèm thông tin người đặt (admin).
  private async getDetail(
    id: string,
    options: { userId?: string; withUser?: boolean } = {}, // withUser là lấy thông tin của user không
  ): Promise<OrderResponseDto> {
    // Điều kiện tìm: luôn có id đơn
    // FindOptionsWhere: điều kiện lọc
    const where: FindOptionsWhere<Order> = { id };
    // Có userId thì thêm điều kiện "đơn phải của user này" (khách chỉ thấy đơn của mình)
    if (options.userId) {
      where.userId = options.userId;
    }
    // Order có hai quan hệ: items (các dòng sản phẩm) và user (người đặt). Mặc định findOne chỉ lấy các cột của bảng orders, không lấy quan hệ. Muốn lấy kèm thì khai báo:

    // Luôn lấy kèm các dòng sản phẩm (order_items)
    // FindOptionsRelations : Quan hệ lấy kèm
    const relations: FindOptionsRelations<Order> = { items: true };

    // Admin thì lấy thêm thông tin người đặt
    if (options.withUser) {
      relations.user = true;
    }
    // Khi đó TypeORM tự JOIN thêm bảng order_items (và users) rồi gắn dữ liệu vào order.items, order.user.
    const order = await this.orderRepo.findOne({
      where,
      relations,
      order: { items: { id: 'ASC' } }, // các dòng sản phẩm xếp theo thứ tự thêm vào
    });
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');

    return plainToInstance(OrderResponseDto, order, {
      excludeExtraneousValues: true,
    });
  }

  // Danh sách đơn có lọc và phân trang. userId để trống thì lấy của mọi user (admin).
  private async paginate(
    query: QueryOrdersDto,
    userId?: string,
  ): Promise<OrderListResponseDto> {
    // Bước 1: đổi page/limit client gửi thành số hợp lệ (xem common/utils/pagination.ts)
    const pageParams = getPageParams(query.page, query.limit);
    // client gửi cho server
    // trả về return {page, limit, skip, take} = pageParams

    // Bước 2: dựng điều kiện lọc
    const where = this.buildListFilter(query, userId); // điều kiện lọc where
    // trả về mảng FindOptionsWhere<Order> || FindOptionsWhere<Order>[]
    // Bước 3: lấy đúng trang cần và đếm tổng số đơn thỏa điều kiện
    const [rows, total] = await this.orderRepo.findAndCount({
      where,
      order: { placedAt: 'DESC', id: 'DESC' }, // đơn mới nhất lên đầu
      skip: pageParams.skip,
      take: pageParams.take,
    });

    // trả về các đơn của trang hiện tại đá áp skip và take
    // tổng số đơn thỏa mãn điều kiện where

    // Bước 4: trả về danh sách kèm thông tin phân trang (page, limit, total, totalPages)
    return plainToInstance(
      OrderListResponseDto,
      { items: rows, ...getPageMeta(pageParams, total) },
      { excludeExtraneousValues: true },
    );
  }

  // Dựng điều kiện lọc cho danh sách đơn
  private buildListFilter(
    query: QueryOrdersDto,
    userId?: string,
  ): FindOptionsWhere<Order> | FindOptionsWhere<Order>[] {
    // Các điều kiện luôn áp dụng (AND với nhau)
    const filters: FindOptionsWhere<Order> = {};
    if (userId) filters.userId = userId; // khách chỉ thấy đơn của mình
    if (query.status) filters.status = query.status;
    if (query.paymentStatus) filters.paymentStatus = query.paymentStatus;

    const keyword = query.keyword?.trim();
    if (!keyword) return filters;

    // Có từ khóa: tìm đơn có mã đơn HOẶC số điện thoại người nhận chứa từ khóa đó.
    // Like('%abc%') nghĩa là "chứa abc ở đâu cũng được" (không cần khớp toàn bộ).
    const likeKeyword = Like(`%${keyword}%`);

    // Phương án 1: khớp theo mã đơn
    const matchByOrderCode: FindOptionsWhere<Order> = {
      ...filters, // giữ lại điều kiện chung (userId, status...), nếu không sẽ lộ đơn người khác
      orderCode: likeKeyword,
    };

    // Phương án 2: khớp theo số điện thoại người nhận
    const matchByPhone: FindOptionsWhere<Order> = {
      ...filters,
      recipientPhone: likeKeyword,
    };

    // Trả về mảng: TypeORM hiểu mỗi phần tử là một phương án và nối bằng OR.
    // Đơn thỏa phương án 1 hoặc phương án 2 đều được lấy.
    return [matchByOrderCode, matchByPhone];
    // matchByOrderCode = { userId: '5', orderCode: Like('%KO26%') }
    // matchByPhone     = { userId: '5', recipientPhone: Like('%KO26%') }
  }
}
