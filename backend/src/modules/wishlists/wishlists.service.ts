import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { plainToInstance } from 'class-transformer';
import { Repository } from 'typeorm';
import { Wishlist } from '../../entities/wishlist.entity.js';
import { Product } from '../../entities/product.entity.js';
import { ProductStatus } from '../products/enums/product-status.enum.js';
import { isDuplicateError } from '../../common/utils/db-error.util.js';
import { getPageMeta, getPageParams } from '../../common/utils/pagination.js';
import { QueryWishlistDto } from './dto/query-wishlist.dto.js';
import {
  WishlistResponseDto,
  WishlistStatusResponseDto,
} from './dto/wishlist.response.dto.js';

@Injectable()
export class WishlistsService {
  constructor(
    @InjectRepository(Wishlist)
    private readonly wishlistRepo: Repository<Wishlist>,
    @InjectRepository(Product)
    private readonly productRepo: Repository<Product>,
  ) {}

  // Danh sách yêu thích của chính user, mới thích nằm trước.
  // Chỉ hiện sản phẩm còn bán (ACTIVE), sản phẩm đã ẩn/ngừng bán thì bỏ qua.
  async findMine(
    userId: string,
    query: QueryWishlistDto,
  ): Promise<WishlistResponseDto> {
    const pageParams = getPageParams(query.page, query.limit);

    const [rows, total] = await this.wishlistRepo.findAndCount({
      where: { userId, product: { status: ProductStatus.ACTIVE } },
      relations: { product: true },
      order: { createdAt: 'DESC', productId: 'DESC' },
      skip: pageParams.skip,
      take: pageParams.take,
    });

    return plainToInstance(
      WishlistResponseDto,
      { items: rows, ...getPageMeta(pageParams, total) },
      { excludeExtraneousValues: true },
    );
  }

  // Thêm yêu thích. Thích nhiều lần vẫn chỉ có một bản ghi (idempotent), không báo lỗi.
  async add(
    userId: string,
    productId: string,
  ): Promise<WishlistStatusResponseDto> {
    // Chỉ thích được sản phẩm tồn tại và còn bán
    const product = await this.productRepo.findOne({
      where: { id: productId, status: ProductStatus.ACTIVE },
    });
    if (!product) throw new NotFoundException('Không tìm thấy sản phẩm');

    try {
      await this.wishlistRepo.insert({ userId, productId });
    } catch (error) {
      // Đã thích rồi (trùng khóa chính) hoặc bấm 2 lần cùng lúc: coi như thành công.
      // Lỗi khác thì ném tiếp.
      if (!isDuplicateError(error)) throw error;
    }

    return this.toStatus(productId, true);
  }

  // Bỏ yêu thích. Chưa thích mà bỏ cũng không báo lỗi (idempotent).
  async remove(
    userId: string,
    productId: string,
  ): Promise<WishlistStatusResponseDto> {
    // Điều kiện có userId nên chỉ xóa được lượt thích của chính mình
    await this.wishlistRepo.delete({ userId, productId });
    return this.toStatus(productId, false);
  }

  private toStatus(
    productId: string,
    isWishlisted: boolean,
  ): WishlistStatusResponseDto {
    return plainToInstance(
      WishlistStatusResponseDto,
      { productId, isWishlisted },
      { excludeExtraneousValues: true },
    );
  }
}
