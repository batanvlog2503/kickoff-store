import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { plainToInstance } from 'class-transformer';
import { Repository } from 'typeorm';
import { ProductVariant } from '../../entities/product-variant.entity.js';
import { Product } from '../../entities/product.entity.js';
import { ProductStatus } from '../products/enums/product-status.enum.js';
import { CreateProductVariantDto } from './dto/create-product-variant.dto.js';
import { UpdateProductVariantDto } from './dto/update-product-variant.dto.js';
import { AdjustStockDto } from './dto/adjust-stock.dto.js';
import {
  ProductVariantResponseDto,
  PublicVariantResponseDto,
} from './dto/product-variant.response.dto.js';
import { isDuplicateError } from '../../common/utils/db-error.util.js';

@Injectable()
export class ProductVariantsService {
  constructor(
    @InjectRepository(ProductVariant)
    private readonly productVariantRepo: Repository<ProductVariant>,
    @InjectRepository(Product)
    private readonly productRepo: Repository<Product>,
  ) {}

  private toAdminDto(v: ProductVariant): ProductVariantResponseDto {
    return plainToInstance(ProductVariantResponseDto, v, {
      excludeExtraneousValues: true,
    });
  }

  private toPublicDtos(list: ProductVariant[]): PublicVariantResponseDto[] {
    const mapped = list.map((v) => ({ ...v, inStock: v.stockQuantity > 0 }));
    return plainToInstance(PublicVariantResponseDto, mapped, {
      excludeExtraneousValues: true,
    });
  }

  private async getProduct(
    productId: string,
    activeOnly = false,
  ): Promise<Product> {
    const p = await this.productRepo.findOne({ where: { id: productId } });
    if (!p || (activeOnly && p.status !== ProductStatus.ACTIVE)) {
      throw new NotFoundException('Không tìm thấy sản phẩm');
    }
    return p;
  }

  private async getEntity(id: string): Promise<ProductVariant> {
    const v = await this.productVariantRepo.findOne({
      where: { id },
      relations: { product: true },
    });
    if (!v) throw new NotFoundException('Không tìm thấy biến thể');
    return v;
  }

  private checkPrices(price: number, compareAtPrice?: number | null) {
    if (compareAtPrice != null && compareAtPrice <= price) {
      throw new BadRequestException('compareAtPrice phải lớn hơn price');
    }
  }

  private conflict(error: unknown, sku?: string): never {
    if (isDuplicateError(error)) {
      throw new ConflictException(
        sku
          ? `SKU "${sku}" hoặc tổ hợp phiên bản/size/màu/tay áo đã tồn tại`
          : 'Tổ hợp phiên bản/size/màu/tay áo đã tồn tại',
      );
    }
    throw error;
  }

  // Công khai: chỉ variant đang bán của sản phẩm ACTIVE
  async findPublicByProductVariant(productId: string) {
    await this.getProduct(productId, true);
    const list = await this.productVariantRepo.find({
      where: { productId, isActive: true },
      order: { versionType: 'ASC', id: 'ASC' },
    });
    return this.toPublicDtos(list);
  }

  async findAdminByProductVariant(productId: string) {
    await this.getProduct(productId);
    const list = await this.productVariantRepo.find({
      where: { productId },
      relations: { product: true },
      order: { versionType: 'ASC', id: 'ASC' },
    });
    return plainToInstance(ProductVariantResponseDto, list, {
      excludeExtraneousValues: true,
    });
  }

  async create(productId: string, dto: CreateProductVariantDto) {
    const product = await this.getProduct(productId);
    this.checkPrices(dto.price, dto.compareAtPrice); // so sánh giá

    try {
      const saved = await this.productVariantRepo.save(
        this.productVariantRepo.create({
          ...dto,
          color: dto.color ?? '',
          compareAtPrice: dto.compareAtPrice ?? null,
          product,
        }),
      );
      return this.toAdminDto(await this.getEntity(saved.id));
    } catch (error) {
      this.conflict(error, dto.sku);
    }
  }

  async update(id: string, dto: UpdateProductVariantDto) {
    const variant = await this.getEntity(id);
    Object.assign(variant, dto);
    if (dto.color !== undefined) variant.color = dto.color ?? '';

    // Kiểm tra giá sau khi gộp
    this.checkPrices(variant.price, variant.compareAtPrice);

    try {
      await this.productVariantRepo.save(variant);
      return this.toAdminDto(await this.getEntity(id));
    } catch (error) {
      this.conflict(error, dto.sku);
    }
  }

  // Điều chỉnh tồn kho: delta > 0 là nhập thêm, delta < 0 là xuất bớt.
  // Phải dùng MỘT câu UPDATE duy nhất (không đọc số cũ rồi ghi số mới),
  // để hai request cùng lúc không ghi đè lên nhau.
  //   UPDATE product_variants
  //   SET stock_quantity = stock_quantity + :delta
  //   WHERE id = :id AND stock_quantity + :delta >= 0
  async adjustStock(id: string, dto: AdjustStockDto) {
    const { delta } = dto;

    // Kiểm tra biến thể tồn tại để trả 404 thay vì báo "không đủ kho"
    await this.getEntity(id);

    const result = await this.productVariantRepo
      .createQueryBuilder()
      // nối với typeOrm đây là câu update của bảng ProductVariant
      .update(ProductVariant)
      // Cộng delta ngay trong DB
      // set là phần Set của câu SQL, stockQuantity là tên field trong entity
      // được ánh xạ sang cột stock_quaniity
      .set({ stockQuantity: () => 'stock_quantity + :delta' })
      // Chỉ cập nhật nếu kết quả không bị âm
      .where('id = :id AND stock_quantity + :delta >= 0', { id, delta })
      .execute();
      //  Chạy câu SQL. Kết quả có result.affected: 1 nếu cập nhật thành công, 0 nếu kho không đủ.

    // Không dòng nào được cập nhật nghĩa là kho sẽ bị âm nếu trừ
    if (result.affected === 0) {
      throw new BadRequestException('Tồn kho không đủ để giảm');
    }

    return this.toAdminDto(await this.getEntity(id));
  }

  async remove(id: string) {
    const variant = await this.getEntity(id);
    await this.productVariantRepo.remove(variant);
  }
}
