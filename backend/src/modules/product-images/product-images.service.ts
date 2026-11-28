import {
  BadRequestException, ConflictException, Injectable, NotFoundException,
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
    @InjectRepository(ProductImage) private readonly repo: Repository<ProductImage>,
    @InjectRepository(Product) private readonly productRepo: Repository<Product>,
    @InjectRepository(MediaAsset) private readonly assetRepo: Repository<MediaAsset>,
    private readonly dataSource: DataSource,
  ) {}

  private toDto(i: ProductImage): ProductImageResponseDto {
    return plainToInstance(ProductImageResponseDto, i, { excludeExtraneousValues: true });
  }

  private async getProduct(productId: string, activeOnly = false): Promise<Product> {
    const p = await this.productRepo.findOne({ where: { id: productId } });
    if (!p || (activeOnly && p.status !== ProductStatus.ACTIVE)) {
      throw new NotFoundException('Không tìm thấy sản phẩm');
    }
    return p;
  }

  private async getEntity(id: string): Promise<ProductImage> {
    const i = await this.repo.findOne({ where: { id } });
    if (!i) throw new NotFoundException('Không tìm thấy ảnh sản phẩm');
    return i;
  }

  // Chỉ một ảnh MAIN mỗi sản phẩm
  private async assertMainFree(
    repo: Repository<ProductImage>,
    productId: string,
    type: ProductImageType,
    exceptId?: string,
  ) {
    if (type !== ProductImageType.MAIN) return;
    const existing = await repo.findOne({ where: { productId, imageType: ProductImageType.MAIN } });
    if (existing && existing.id !== exceptId) {
      throw new ConflictException('Sản phẩm đã có ảnh MAIN, hãy sửa hoặc xóa ảnh đó');
    }
  }

  private async makePrimary(manager: EntityManager, image: Pick<ProductImage, 'id' | 'productId'>) {
    await manager.update(ProductImage, { productId: image.productId }, { isPrimary: false });
    await manager.update(ProductImage, { id: image.id }, { isPrimary: true });
  }

  async findByProduct(productId: string, activeOnly = true): Promise<ProductImagesByProductResponseDto> {
    const product = await this.getProduct(productId, activeOnly);
    const images = await this.repo.find({
      where: { productId },
      order: { sortOrder: 'ASC', id: 'ASC' },
    });
    return plainToInstance(
      ProductImagesByProductResponseDto,
      { product, images },
      { excludeExtraneousValues: true },
    );
  }

  async create(productId: string, dto: CreateProductImageDto) {
    await this.getProduct(productId);
    if (!(await this.assetRepo.exists({ where: { id: dto.mediaAssetId } }))) {
      throw new BadRequestException('mediaAssetId không tồn tại');
    }

    const type = dto.imageType ?? ProductImageType.GALLERY;

    const id = await this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(ProductImage);
      await this.assertMainFree(repo, productId, type);

      const last = await repo
        .createQueryBuilder('i')
        .select('MAX(i.sortOrder)', 'max')
        .where('i.productId = :productId', { productId })
        .getRawOne<{ max: string | null }>();
      const hasAny = last?.max != null;
      const nextOrder = hasAny ? Number(last!.max) + 1 : 0;
      const wantPrimary = !hasAny || dto.isPrimary === true;

      const saved = await repo.save(
        repo.create({
          product: { id: productId } as Product,
          mediaAsset: { id: dto.mediaAssetId } as MediaAsset,
          imageType: type,
          sortOrder: nextOrder,
          isPrimary: false,
        }),
      );

      if (wantPrimary) await this.makePrimary(manager, { id: saved.id, productId });
      return saved.id;
    });

    return this.toDto(await this.getEntity(id));
  }

  async update(id: string, dto: UpdateProductImageDto) {
    const image = await this.getEntity(id);

    if (dto.isPrimary === false && image.isPrimary) {
      throw new BadRequestException('Hãy chọn ảnh khác làm primary thay vì bỏ primary của ảnh này');
    }

    await this.dataSource.transaction(async (manager) => {
      if (dto.imageType !== undefined) {
        await this.assertMainFree(manager.getRepository(ProductImage), image.productId, dto.imageType, id);
      }
      const { isPrimary, ...rest } = dto;
      if (Object.keys(rest).length > 0) {
        await manager.update(ProductImage, { id }, rest);
      }
      if (isPrimary === true && !image.isPrimary) {
        await this.makePrimary(manager, image);
      }
    });

    return this.toDto(await this.getEntity(id));
  }

  async reorder(productId: string, imageIds: string[]) {
    await this.getProduct(productId);

    const count = await this.repo.count({ where: { productId } });
    if (imageIds.length !== count) {
      throw new BadRequestException('imageIds phải liệt kê đủ mọi ảnh của sản phẩm');
    }

    await this.dataSource.transaction(async (manager) => {
      for (let i = 0; i < imageIds.length; i++) {
        const result = await manager.update(ProductImage, { id: imageIds[i], productId }, { sortOrder: i });
        if (result.affected === 0) {
          throw new BadRequestException(`Ảnh ${imageIds[i]} không thuộc sản phẩm này`);
        }
      }
    });

    return this.findByProduct(productId, false);
  }

  async remove(id: string) {
    const image = await this.getEntity(id);

    await this.dataSource.transaction(async (manager) => {
      await manager.delete(ProductImage, { id });

      if (image.isPrimary) {
        const next = await manager.findOne(ProductImage, {
          where: { productId: image.productId },
          order: { sortOrder: 'ASC', id: 'ASC' },
        });
        if (next) await this.makePrimary(manager, next);
      }
    });
  }
}