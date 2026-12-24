import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { plainToInstance } from 'class-transformer';
import { In, Repository } from 'typeorm';
import { Cart } from '../../entities/cart.entity.js';
import { CartItem } from '../../entities/cart-item.entity.js';
import { ProductVariant } from '../../entities/product-variant.entity.js';
import { ProductImage } from '../../entities/product-image.entity.js';
import { CustomDesign } from '../../entities/custom-design.entity.js';
import { VersionType } from '../product-variants/enums/version-type.enum.js';
import { ProductStatus } from '../products/enums/product-status.enum.js';
import { isDuplicateError } from '../../common/utils/db-error.util.js';
import { CartItemIssue } from './enums/cart-item-issue.enum.js';
import { AddCartItemDto } from './dto/add-cart-item.dto.js';
import { UpdateCartItemDto } from './dto/update-cart-item.dto.js';
import { CartResponseDto } from './dto/cart.response.dto.js';
//  id: string;  userId: string; user: User;tems: CartItem[];  updatedAt: Date;
const MAX_QUANTITY_PER_LINE = 10;

@Injectable()
export class CartsService {
  constructor(
    @InjectRepository(Cart)
    private readonly cartRepo: Repository<Cart>,
    @InjectRepository(CartItem)
    private readonly cartItemRepo: Repository<CartItem>,
    @InjectRepository(ProductVariant)
    private readonly variantRepo: Repository<ProductVariant>,
    @InjectRepository(ProductImage)
    private readonly productImageRepo: Repository<ProductImage>,
    @InjectRepository(CustomDesign)
    private readonly designRepo: Repository<CustomDesign>,
  ) {}

  // Giỏ luôn lấy theo userId từ JWT, tạo mới nếu chưa có
  private async getOrCreateCart(userId: string): Promise<Cart> {
    const existing = await this.cartRepo.findOne({ where: { userId } });
    if (existing) return existing;

    try {
      const cart = this.cartRepo.create({ userId });
      return await this.cartRepo.save(cart);
    } catch (error) {
      // 2 request cùng lúc cùng tạo giỏ: UNIQUE(user_id) chặn, lấy giỏ đã được tạo
      if (isDuplicateError(error)) {
        return this.cartRepo.findOneOrFail({ where: { userId } });
      }
      throw error;
    }
  }

  // '' thay NULL vì 2 cột này nằm trong UNIQUE key
  private normalizeCustom(dto: AddCartItemDto) {
    const customName = (dto.customName ?? '').trim().toUpperCase();
    const customNumber = (dto.customNumber ?? '').trim();

    if (customName && !/^[\p{L} .'-]+$/u.test(customName)) {
      throw new BadRequestException('Tên in chỉ gồm chữ cái, khoảng trắng'); // custome chỉ gồm chữ cái và khoảng trắng
    }
    return { customName, customNumber };
  }

  // Tên, số và thiết kế của dòng sẽ thêm vào giỏ
  private async getPrint(
    userId: string,
    dto: AddCartItemDto,
    versionType: VersionType,
  ) {
    // Áo thường: tên và số khách gõ ở trang sản phẩm
    if (versionType !== VersionType.CUSTOM) {
      if (dto.customDesignId) {
        throw new BadRequestException('Áo này không dùng thiết kế riêng');
      }
      return { ...this.normalizeCustom(dto), customDesignId: '0' };
    }

    // Áo thiết kế riêng: tên và số nằm sẵn trong thiết kế
    if (!dto.customDesignId) {
      throw new BadRequestException('Hãy thiết kế áo trước khi thêm vào giỏ');
    }
    const design = await this.designRepo.findOne({
      where: { id: dto.customDesignId, userId },
    });
    if (!design) throw new NotFoundException('Không tìm thấy thiết kế');
    return { customName: '', customNumber: '', customDesignId: design.id };
  }

  private getIssue(item: CartItem): CartItemIssue | null {
    // trả về trạng thái của item đó
    const variant = item.productVariant;
    if (!variant.isActive || variant.product.status !== ProductStatus.ACTIVE) {
      return CartItemIssue.UNAVAILABLE;
    }
    if (variant.stockQuantity === 0) {
      return CartItemIssue.OUT_OF_STOCK;
    }
    if (item.quantity > variant.stockQuantity) {
      return CartItemIssue.INSUFFICIENT_STOCK; // số lượng mua lớn hơn tồn kho
    }
    return null;
  }

  // Ảnh đại diện của product: ưu tiên is_primary, sau đó sort_order nhỏ nhất.
  // Một query cho cả giỏ, tránh N+1.
  // productIds[] llaf mảng trả về tất cả sản phẩm khác nhau
  private async getImageByProduct(
    productIds: string[],
  ): Promise<Map<string, ProductImage>> {
    const map = new Map<string, ProductImage>();
    if (productIds.length === 0) return map;

    const images = await this.productImageRepo.find({
      where: { productId: In(productIds) },
      order: { isPrimary: 'DESC', sortOrder: 'ASC', id: 'ASC' },
    });
    for (const img of images) {
      // ảnh đầu tiên gặp của mỗi product chính là ảnh được ưu tiên nhất
      if (!map.has(img.productId)) {
        map.set(img.productId, img);
      }
    }
    return map;
  }

  // build cart dựng ra dữ liệu giỏ hàng đầy đủ để trả về cho clienet
  private async buildCart(cart: Cart): Promise<CartResponseDto> {
    // items này tìm cart và tìm các cartItems có trong Cart
    const items = await this.cartItemRepo.find({
      where: { cartId: cart.id },
      relations: { productVariant: { product: true } },
      order: { id: 'ASC' },
    });

    const imageMap = await this.getImageByProduct([
      ...new Set(items.map((i) => i.productVariant.productId)),
    ]); // đây là mảng set tập hợp các productId khác nhau của cartItems

    // Thiết kế của các áo làm riêng, cũng lấy bằng một query
    const designs = await this.designRepo.find({
      where: { id: In(items.map((item) => item.customDesignId)) },
    });
    const designMap = new Map(designs.map((design) => [design.id, design]));

    let totalQuantity = 0;
    let subtotal = 0;
    let hasIssues = false;

    // tính tổng trả về dữ liệu của từng sản phẩm thu hét vào lines[]
    // cái lines này trả về CartItemsResponseDto
    const lines = items.map((item) => {
      const variant = item.productVariant;
      const design = designMap.get(item.customDesignId) ?? null;
      const issue = this.getIssue(item);
      // nếu issue trả về thì chứng tỏ có vấn đề
      const lineTotal = variant.price * item.quantity; // giá thật * số lượng

      if (issue) {
        hasIssues = true;
      } else {
        totalQuantity += item.quantity; //
        subtotal += lineTotal;
      }

      return {
        id: item.id,
        quantity: item.quantity,
        // Áo làm riêng: tên và số lấy từ thiết kế, sửa thiết kế thì giỏ đổi theo
        customName: design?.customName ?? item.customName,
        customNumber: design?.customNumber ?? item.customNumber,
        design,
        // giá luôn lấy từ variant hiện tại, không lưu trong giỏ
        unitPrice: variant.price,
        compareAtPrice: variant.compareAtPrice, // giá ban đầu
        lineTotal,
        availableStock: variant.stockQuantity,
        issue,
        variant,
        product: variant.product, // trả về sản phẩm đó
        image: imageMap.get(variant.productId)?.mediaAsset ?? null, // trả về ảnh sản phẩm hoặc null
      };
    });

    return plainToInstance(
      CartResponseDto,
      { id: cart.id, items: lines, totalQuantity, subtotal, hasIssues },
      { excludeExtraneousValues: true },
    );
  }

  async getMyCart(userId: string): Promise<CartResponseDto> {
    const cart = await this.getOrCreateCart(userId); // check xem cart này tồn tại không đã không thì tạo
    return this.buildCart(cart);
  }

  // Thêm 1 biến thể (size/màu...) vào giỏ của user đang đăng nhập.
  // Nếu cùng biến thể + cùng tên/số in đã có trong giỏ thì cộng dồn số lượng.
  async addItem(userId: string, dto: AddCartItemDto): Promise<CartResponseDto> {
    // Bước 1: tìm variant kèm product cha để kiểm tra trạng thái bán
    const variant = await this.variantRepo.findOne({
      where: { id: dto.productVariantId },
      relations: { product: true },
    });
    // Không có, variant bị tắt hoặc product không ACTIVE: coi như không tồn tại
    if (
      !variant ||
      !variant.isActive ||
      variant.product.status !== ProductStatus.ACTIVE
    ) {
      throw new NotFoundException('Không tìm thấy biến thể sản phẩm');
    }

    // Bước 2: chuẩn hóa tên/số in ('' thay vì null, tên viết hoa) và validate ký tự
    const { customName, customNumber, customDesignId } = await this.getPrint(
      userId,
      dto,
      variant.versionType,
    );
    // Không gửi quantity thì mặc định thêm 1
    const addQty = dto.quantity ?? 1;
    // Giỏ lấy theo userId từ JWT, chưa có thì tạo mới
    const cart = await this.getOrCreateCart(userId);

    // Khóa nhận diện 1 dòng trong giỏ, khớp với UNIQUE key của cart_items:
    // cùng áo nhưng khác tên/số in thì là dòng khác nhau
    const where = {
      cartId: cart.id,
      productVariantId: variant.id,
      customName,
      customNumber,
      customDesignId,
    };

    // Bước 3: tìm dòng đã có, tính số lượng sau khi cộng và kiểm tra với tồn kho
    const existing = await this.cartItemRepo.findOne({ where });
    const newQty = (existing?.quantity ?? 0) + addQty; // chưa có dòng thì tính từ 0
    this.checkQuantity(newQty, variant.stockQuantity); // vượt tồn kho/giới hạn thì ném lỗi

    if (existing) {
      // Bước 4a: đã có dòng này, chỉ cập nhật số lượng
      existing.quantity = newQty;
      await this.cartItemRepo.save(existing);
    } else {
      // Bước 4b: chưa có, tạo dòng mới
      try {
        await this.cartItemRepo.save(
          this.cartItemRepo.create({ ...where, quantity: addQty }),
        );
      } catch (error) {
        // Vào đây khi INSERT bị lỗi. Nguyên nhân thường gặp: người dùng bấm "Thêm" 2 lần
        // liền nhau. Cả 2 request cùng thấy "giỏ chưa có dòng này" ở bước 3, nên cùng INSERT.
        //   - Request A INSERT trước -> thành công.
        //   - Request B INSERT sau -> PostgreSQL từ chối vì trùng UNIQUE key
        //     (cartId + variant + tên in + số in), và ném lỗi "duplicate" xuống đây.
        // Ý tưởng xử lý: dòng đã tồn tại rồi (do A tạo), nên B không tạo mới nữa
        // mà cộng số lượng vào dòng đó.

        // Nếu lỗi KHÔNG phải kiểu trùng key (mất kết nối DB, lỗi khóa ngoại...)
        // thì là lỗi thật, ném tiếp cho filter xử lý, không được nuốt mất.
        if (!isDuplicateError(error)) throw error;

        // Lấy dòng mà request A vừa tạo (chắc chắn có, nên dùng findOneOrFail)
        const row = await this.cartItemRepo.findOneOrFail({ where });
        // Cộng số lượng của B vào dòng của A. Ví dụ mỗi bên thêm 1 -> dòng có quantity = 2
        const qty = row.quantity + addQty;
        // Kiểm tra tồn kho lại, vì số lượng đã khác so với lúc kiểm tra ở bước 3
        this.checkQuantity(qty, variant.stockQuantity);
        row.quantity = qty;
        await this.cartItemRepo.save(row);
      }
    }

    // Bước 5: trả về giỏ đầy đủ (giá, tồn kho, ảnh, issue) để client cập nhật UI
    return this.buildCart(cart);
  }

  async updateItem(
    userId: string,
    itemId: string,
    dto: UpdateCartItemDto,
  ): Promise<CartResponseDto> {
    const cart = await this.getOrCreateCart(userId);
    // lọc theo cartId để user không sửa được item của giỏ khác
    const item = await this.cartItemRepo.findOne({
      where: { id: itemId, cartId: cart.id },
      relations: { productVariant: true },
    });
    if (!item) throw new NotFoundException('Không tìm thấy sản phẩm trong giỏ');

    this.checkQuantity(dto.quantity, item.productVariant.stockQuantity);
    item.quantity = dto.quantity;
    await this.cartItemRepo.save(item);

    return this.buildCart(cart);
  }

  async removeItem(userId: string, itemId: string): Promise<CartResponseDto> {
    const cart = await this.getOrCreateCart(userId);
    const result = await this.cartItemRepo.delete({
      id: itemId,
      cartId: cart.id,
    });
    if (!result.affected) {
      throw new NotFoundException('Không tìm thấy sản phẩm trong giỏ');
    }
    return this.buildCart(cart);
  }

  async clear(userId: string): Promise<CartResponseDto> {
    const cart = await this.getOrCreateCart(userId);
    await this.cartItemRepo.delete({ cartId: cart.id });
    return this.buildCart(cart);
  }

  private checkQuantity(quantity: number, stock: number) {
    if (quantity > MAX_QUANTITY_PER_LINE) {
      throw new BadRequestException(
        `Mỗi dòng tối đa ${MAX_QUANTITY_PER_LINE} sản phẩm`,
      );
    }
    if (quantity > stock) {
      throw new BadRequestException(`Chỉ còn ${stock} sản phẩm trong kho`);
    }
  }
}
