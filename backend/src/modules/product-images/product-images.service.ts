import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { plainToInstance } from 'class-transformer';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { ProductImage } from '../../entities/product-image.entity.js';
import { Product } from '../../entities/product.entity.js';
import { MediaAsset } from '../../entities/media-asset.entity.js';
import { ProductStatus } from '../products/enums/product-status.enum.js';
import { ProductImageType } from './enums/product-image-type.enum.js';
import { CreateProductImageDto } from './dto/create-product-image.dto.js';
import { UpdateProductImageDto } from './dto/update-product-image.dto.js';
import { ProductImageResponseDto } from './dto/product-image.response.dto.js';
import { ProductImagesByProductResponseDto } from './dto/product-images-by-product.response.dto.js';

@Injectable()
export class ProductImagesService {
  constructor(
    @InjectRepository(ProductImage)
    private readonly productImageRepo: Repository<ProductImage>,
    @InjectRepository(Product)
    private readonly productRepo: Repository<Product>,
    @InjectRepository(MediaAsset)
    private readonly assetRepo: Repository<MediaAsset>,
    private readonly dataSource: DataSource,
  ) {}

  private toDto(image: ProductImage): ProductImageResponseDto {
    return plainToInstance(ProductImageResponseDto, image, {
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

  private async getEntity(id: string): Promise<ProductImage> {
    const image = await this.productImageRepo.findOne({ where: { id } });
    if (!image) throw new NotFoundException('Không tìm thấy ảnh sản phẩm');
    return image;
  }

  // Chỉ một ảnh MAIN mỗi sản phẩm
  private async assertMainFree(
    repo: Repository<ProductImage>,
    productId: string,
    type: ProductImageType,
    exceptId?: string,
  ) {
    if (type !== ProductImageType.MAIN) return;
    const existing = await repo.findOne({
      where: { productId, imageType: ProductImageType.MAIN },
    });
    if (existing && existing.id !== exceptId) {
      // tránh xóa ảnh đang sửa

      throw new ConflictException(
        'Sản phẩm đã có ảnh MAIN, hãy sửa hoặc xóa ảnh đó',
      );
    }
  }

  private async makePrimary(
    //
    manager: EntityManager,
    image: Pick<ProductImage, 'id' | 'productId'>,

    // image chỉ cần có id và productId không cần cả entity
  ) {
    await manager.update(
      //setup full thành false rồi cập nhật id đó
      ProductImage,
      { productId: image.productId },
      { isPrimary: false },
    );
    await manager.update(ProductImage, { id: image.id }, { isPrimary: true });
  }

  // product with product-images[]
  async findByProduct(
    productId: string,
    activeOnly = true,
  ): Promise<ProductImagesByProductResponseDto> {
    const product = await this.getProduct(productId, activeOnly);
    const images = await this.productImageRepo.find({
      where: { productId },
      order: { sortOrder: 'ASC', id: 'ASC' },
    });
    return plainToInstance(
      ProductImagesByProductResponseDto,
      { product, images },
      { excludeExtraneousValues: true },
    );
  }

  async checkAsset(id: string) {
    if (!id) {
      throw new NotFoundException('Không tìm thấy id của ảnh media');
    }

    const mediaAsset = await this.assetRepo.findOne({ where: { id: id } });

    if (!mediaAsset) {
      throw new NotFoundException('không tìm thấy ảnh của sản phẩm đang thêm');
    }

    return mediaAsset;
  }
  async create(productId: string, dto: CreateProductImageDto) {
    // Giai đoạn 1: kiểm tra sản phẩm có tồn tại (không thì 404)
    await this.getProduct(productId);

    // Giai đoạn 2: kiểm tra file ảnh (media asset) có tồn tại
    if (!(await this.checkAsset(dto.mediaAssetId))) {
      throw new BadRequestException('mediaAssetId không tồn tại');
    }

    // Giai đoạn 3: chọn loại ảnh, không gửi thì mặc định GALLERY
    const imageType = dto.imageType ?? ProductImageType.GALLERY;

    // Giai đoạn 4: transaction, lỗi ở bước nào thì hoàn tác toàn bộ
    const id = await this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(ProductImage);

      // 4.1: mỗi sản phẩm chỉ được một ảnh MAIN (trùng thì 409)
      await this.assertMainFree(repo, productId, imageType);

      // 4.2: tính sortOrder kế tiếp = max hiện có + 1 (chưa có ảnh nào thì 0)
      const last = await repo
        .createQueryBuilder('i')
        .select('MAX(i.sortOrder)', 'max')
        .where('i.productId = :productId', { productId })
        .getRawOne<{ max: string | null }>();
      const hasAny = last?.max != null;
      const nextOrder = hasAny ? Number(last!.max) + 1 : 0;

      // 4.3: ảnh đầu tiên luôn là primary; ảnh sau chỉ khi gửi isPrimary: true
      const wantPrimary = !hasAny || dto.isPrimary === true;

      // 4.4: lưu ảnh (isPrimary tạm để false, bước 4.5 mới đặt)
      const saved = await repo.save(
        repo.create({
          product: { id: productId } as Product,
          mediaAsset: { id: dto.mediaAssetId } as MediaAsset,
          imageType: imageType,
          sortOrder: nextOrder,
          isPrimary: false,
        }),
      );

      // 4.5: nếu cần thì tắt primary của ảnh cũ và bật cho ảnh mới
      if (wantPrimary)
        await this.makePrimary(manager, { id: saved.id, productId });
      return saved.id;
    });

    // Giai đoạn 5: đọc lại ảnh vừa tạo (có đủ mediaAsset) rồi trả về dạng DTO
    return this.toDto(await this.getEntity(id));
  }

  async update(id: string, dto: UpdateProductImageDto) {
    const image = await this.getEntity(id);

    if (dto.isPrimary === false && image.isPrimary) {
      throw new BadRequestException(
        'Hãy chọn ảnh khác làm primary thay vì bỏ primary của ảnh này',
      );
    }

    await this.dataSource.transaction(async (manager) => {
      if (dto.imageType !== undefined) {
        await this.assertMainFree(
          manager.getRepository(ProductImage),
          image.productId,
          dto.imageType,
          id,
        );
      }
      const { isPrimary, ...rest } = dto;
      if (Object.keys(rest).length > 0) {
        await manager.update(ProductImage, { id }, rest);
      }

      // nếu muốn cập nhật ảnh là Main và ảnh đó không phải là main
      if (isPrimary === true && !image.isPrimary) {
        await this.makePrimary(manager, image);
      }
    });

    return this.toDto(await this.getEntity(id));
  }

  async remove(id: string) {
    const image = await this.getEntity(id);

    await this.dataSource.transaction(async (manager) => {
      await manager.delete(ProductImage, { id });

      if (image.isPrimary) {
        const nextProductImage = await manager.findOne(ProductImage, {
          where: { productId: image.productId },
          order: { sortOrder: 'ASC', id: 'ASC' },
        });
        if (nextProductImage) await this.makePrimary(manager, nextProductImage);
      }
    });
  }
}
