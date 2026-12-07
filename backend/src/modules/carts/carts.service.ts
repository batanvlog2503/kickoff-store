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
import { ProductStatus } from '../products/enums/product-status.enum.js';
import { isDuplicateError } from '../../common/utils/db-error.util.js';
import { CartItemIssue } from './enums/cart-item-issue.enum.js';
import { AddCartItemDto } from './dto/add-cart-item.dto.js';
import { UpdateCartItemDto } from './dto/update-cart-item.dto.js';
import { CartResponseDto } from './dto/cart.response.dto.js';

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
  ) {}

  // Giỏ luôn lấy theo userId từ JWT, tạo mới nếu chưa có
  private async getOrCreateCart(userId: string): Promise<Cart> {
    const existing = await this.cartRepo.findOne({ where: { userId } });
    if (existing) return existing;

    try {
      return await this.cartRepo.save(this.cartRepo.create({ userId }));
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
      throw new BadRequestException('Tên in chỉ gồm chữ cái, khoảng trắng');
    }
    return { customName, customNumber };
  }

  private getIssue(item: CartItem): CartItemIssue | null {
    const variant = item.productVariant;
    if (!variant.isActive || variant.product.status !== ProductStatus.ACTIVE) {
      return CartItemIssue.UNAVAILABLE;
    }
    if (variant.stockQuantity === 0) return CartItemIssue.OUT_OF_STOCK;
    if (item.quantity > variant.stockQuantity) {
      return CartItemIssue.INSUFFICIENT_STOCK;
    }
    return null;
  }

  // Ảnh đại diện của product: ưu tiên is_primary, sau đó sort_order nhỏ nhất.
  // Một query cho cả giỏ, tránh N+1.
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
      if (!map.has(img.productId)) map.set(img.productId, img);
    }
    return map;
  }

  private async buildCart(cart: Cart): Promise<CartResponseDto> {
    const items = await this.cartItemRepo.find({
      where: { cartId: cart.id },
      relations: { productVariant: { product: true } },
      order: { id: 'ASC' },
    });

    const imageMap = await this.getImageByProduct([
      ...new Set(items.map((i) => i.productVariant.productId)),
    ]);

    let totalQuantity = 0;
    let subtotal = 0;
    let hasIssues = false;

    const lines = items.map((item) => {
      const variant = item.productVariant;
      const issue = this.getIssue(item);
      const lineTotal = variant.price * item.quantity;

      if (issue) {
        hasIssues = true;
      } else {
        totalQuantity += item.quantity;
        subtotal += lineTotal;
      }

      return {
        id: item.id,
        quantity: item.quantity,
        customName: item.customName,
        customNumber: item.customNumber,
        // giá luôn lấy từ variant hiện tại, không lưu trong giỏ
        unitPrice: variant.price,
        compareAtPrice: variant.compareAtPrice,
        lineTotal,
        availableStock: variant.stockQuantity,
        issue,
        variant,
        product: variant.product,
        image: imageMap.get(variant.productId)?.mediaAsset ?? null,
      };
    });

    return plainToInstance(
      CartResponseDto,
      { id: cart.id, items: lines, totalQuantity, subtotal, hasIssues },
      { excludeExtraneousValues: true },
    );
  }

  async getMyCart(userId: string): Promise<CartResponseDto> {
    const cart = await this.getOrCreateCart(userId);
    return this.buildCart(cart);
  }

  async addItem(userId: string, dto: AddCartItemDto): Promise<CartResponseDto> {
    const variant = await this.variantRepo.findOne({
      where: { id: dto.productVariantId },
      relations: { product: true },
    });
    if (
      !variant ||
      !variant.isActive ||
      variant.product.status !== ProductStatus.ACTIVE
    ) {
      throw new NotFoundException('Không tìm thấy biến thể sản phẩm');
    }

    const { customName, customNumber } = this.normalizeCustom(dto);
    const addQty = dto.quantity ?? 1;
    const cart = await this.getOrCreateCart(userId);

    const where = {
      cartId: cart.id,
      productVariantId: variant.id,
      customName,
      customNumber,
    };

    const existing = await this.cartItemRepo.findOne({ where });
    const newQty = (existing?.quantity ?? 0) + addQty;
    this.assertQuantity(newQty, variant.stockQuantity);

    if (existing) {
      existing.quantity = newQty;
      await this.cartItemRepo.save(existing);
    } else {
      try {
        await this.cartItemRepo.save(
          this.cartItemRepo.create({ ...where, quantity: addQty }),
        );
      } catch (error) {
        // bấm 2 lần cùng lúc: dòng đã được tạo bởi request kia, cộng dồn vào đó
        if (!isDuplicateError(error)) throw error;
        const row = await this.cartItemRepo.findOneOrFail({ where });
        const qty = row.quantity + addQty;
        this.assertQuantity(qty, variant.stockQuantity);
        row.quantity = qty;
        await this.cartItemRepo.save(row);
      }
    }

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

    this.assertQuantity(dto.quantity, item.productVariant.stockQuantity);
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

  private assertQuantity(quantity: number, stock: number) {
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
