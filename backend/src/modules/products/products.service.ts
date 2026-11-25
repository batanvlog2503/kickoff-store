import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { plainToInstance } from 'class-transformer';
import { FindOptionsRelations, Repository } from 'typeorm';
import { Product } from '../../entities/product.entity.js';
import { KitDesign } from '../../entities/kit-design.entity.js';
import { ProductStatus } from './enums/product-status.enum.js';
import { CreateProductDto } from './dto/create-product.dto.js';
import { UpdateProductDto } from './dto/update-product.dto.js';
import { QueryProductsDto } from './dto/query-products.dto.js';
import {
  ProductPaginationResponseDto,
  ProductResponseDto,
} from './dto/product.response.dto.js';
import {
  isDuplicateError,
  isReferencedError,
} from '../../common/utils/db-error.util.js';

const RELATIONS: FindOptionsRelations<Product> = {
  kitDesign: { team: { logoAsset: true }, season: true, competition: true },
};

// à kiểu dữ liệu (TypeScript type) của TypeORM, dùng để quy định những quan hệ (relations) nào của entity Product sẽ được tải khi truy vấn database.
@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepo: Repository<Product>,
    @InjectRepository(KitDesign)
    private readonly kitRepo: Repository<KitDesign>,
  ) {}

  private toDto(product: Product): ProductResponseDto {
    return plainToInstance(ProductResponseDto, product, {
      excludeExtraneousValues: true,
    });
  }

  private toDtos(list: Product[]): ProductResponseDto[] {
    return plainToInstance(ProductResponseDto, list, {
      excludeExtraneousValues: true,
    });
  }

  private async getEntity(id: string): Promise<Product> {
    const p = await this.productRepo.findOne({
      where: { id },
      relations: RELATIONS,
    });
    if (!p) throw new NotFoundException('Không tìm thấy sản phẩm');
    return p;
  }

  private async getKitDesign(kitDesignId: string): Promise<KitDesign> {
    const kit = await this.kitRepo.findOne({ where: { id: kitDesignId } });
    if (!kit) throw new BadRequestException('kitDesignId không tồn tại');
    return kit;
  }

  async findAll(
    query: QueryProductsDto,
    publicOnly = true,
  ): Promise<ProductPaginationResponseDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const qb = this.productRepo
      .createQueryBuilder('p')
      .leftJoinAndSelect('p.kitDesign', 'kit')
      .leftJoinAndSelect('kit.team', 'team')
      .leftJoinAndSelect('team.logoAsset', 'teamLogo')
      .leftJoinAndSelect('kit.season', 'season')
      .leftJoinAndSelect('kit.competition', 'competition')
      .skip((page - 1) * limit)
      .take(limit);

    if (query.sort === 'name') {
      qb.orderBy('p.name', 'ASC');
    } else {
      qb.orderBy('p.isFeatured', 'DESC').addOrderBy('p.createdAt', 'DESC');
    }

    if (publicOnly) {
      qb.andWhere('p.status = :active', { active: ProductStatus.ACTIVE });
    } else if (query.status) {
      qb.andWhere('p.status = :status', { status: query.status });
    }

    if (query.kitDesignId)
      qb.andWhere('p.kitDesignId = :kid', { kid: query.kitDesignId });
    if (query.teamId) qb.andWhere('kit.teamId = :tid', { tid: query.teamId });
    if (query.seasonId)
      qb.andWhere('kit.seasonId = :sid', { sid: query.seasonId });
    if (query.competitionId)
      qb.andWhere('kit.competitionId = :cid', { cid: query.competitionId });
    if (query.productType)
      qb.andWhere('p.productType = :pt', { pt: query.productType });
    if (query.isFeatured !== undefined)
      qb.andWhere('p.isFeatured = :f', { f: query.isFeatured });
    if (query.search) qb.andWhere('p.name LIKE :s', { s: `%${query.search}%` });

    const [items, total] = await qb.getManyAndCount();
    return { items: this.toDtos(items), total, page, limit };
  }

  async findOne(id: string, publicOnly = true) {
    const p = await this.getEntity(id);
    if (publicOnly && p.status !== ProductStatus.ACTIVE) {
      throw new NotFoundException('Không tìm thấy sản phẩm');
    }
    return this.toDto(p);
  }

  async findBySlug(slug: string) {
    const p = await this.productRepo.findOne({
      where: { slug, status: ProductStatus.ACTIVE },
      relations: RELATIONS,
    });
    if (!p) throw new NotFoundException('Không tìm thấy sản phẩm');
    return this.toDto(p);
  }

  async create(dto: CreateProductDto): Promise<ProductResponseDto> {
    const { kitDesignId, ...rest } = dto;
    const kitDesign = kitDesignId ? await this.getKitDesign(kitDesignId) : null;

    try {
      const saved = await this.productRepo.save(
        this.productRepo.create({ ...rest, kitDesign }),
      );
      return this.toDto(await this.getEntity(saved.id));
    } catch (error) {
      if (isDuplicateError(error)) {
        throw new ConflictException(`Slug "${dto.slug}" đã tồn tại`);
      }
      throw error;
    }
  }

  async update(id: string, dto: UpdateProductDto):Promise<ProductResponseDto> {
    const product = await this.getEntity(id);
    const { kitDesignId, ...rest } = dto;
    Object.assign(product, rest);

    // undefined: giữ nguyên, null: gỡ liên kết
    if (kitDesignId !== undefined) {
      product.kitDesign = kitDesignId
        ? await this.getKitDesign(kitDesignId)
        : null;
    }

    try {
      await this.productRepo.save(product);
      return this.toDto(await this.getEntity(id));
    } catch (error) {
      if (isDuplicateError(error)) {
        throw new ConflictException(`Slug "${dto.slug}" đã tồn tại`);
      }
      throw error;
    }
  }

  async remove(id: string) {
    const product = await this.getEntity(id);
    try {
      await this.productRepo.remove(product);
    } catch (error) {
      if (isReferencedError(error)) {
        throw new ConflictException(
          'Sản phẩm đã có đánh giá, hãy chuyển sang ARCHIVED thay vì xóa',
        );
      }
      throw error;
    }
  }
}
