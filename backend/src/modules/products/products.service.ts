import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  OnApplicationBootstrap,
} from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import { InjectRepository } from '@nestjs/typeorm';
import { plainToInstance } from 'class-transformer';
import { FindOptionsRelations, In, Repository } from 'typeorm';
import { Product } from '../../entities/product.entity.js';
import { KitDesign } from '../../entities/kit-design.entity.js';
import { ProductVariant } from '../../entities/product-variant.entity.js';
import { ProductImage } from '../../entities/product-image.entity.js';
import { ProductStatus } from './enums/product-status.enum.js';
import { clearProductCache, readProductCache } from './product-cache.js';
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

// Phải bằng PAGE_SIZE trong frontend/src/api/products.ts thì bản tải sẵn mới được dùng
const SHOP_PAGE_SIZE = 200;

const RELATIONS: FindOptionsRelations<Product> = {
  kitDesign: { team: { logoAsset: true }, season: true, competition: true },
};

// à kiểu dữ liệu (TypeScript type) của TypeORM, dùng để quy định những quan hệ (relations) nào của entity Product sẽ được tải khi truy vấn database.
@Injectable()
export class ProductsService implements OnApplicationBootstrap {
  private readonly logger = new Logger(ProductsService.name);

  constructor(
    @InjectRepository(Product)
    private readonly productRepo: Repository<Product>,
    @InjectRepository(KitDesign)
    private readonly kitRepo: Repository<KitDesign>,
    @InjectRepository(ProductVariant)
    private readonly variantRepo: Repository<ProductVariant>,
    @InjectRepository(ProductImage)
    private readonly imageRepo: Repository<ProductImage>,
    @Inject(CACHE_MANAGER) private readonly cache: Cache,
  ) {}

  // Backend vừa chạy: bỏ bản lưu cũ và tải sẵn danh sách,
  // để người đầu tiên mở web không phải chờ
  async onApplicationBootstrap() {
    try {
      await clearProductCache(this.cache);
      await this.findForShop({ page: 1, limit: SHOP_PAGE_SIZE });
    } catch (error) {
      this.logger.warn(
        `Chưa tải sẵn được danh sách áo: ${error instanceof Error ? error.message : 'Không rõ'}`,
      );
    }
  }

  // Danh sách cho khách. Chỉ lưu sẵn trang đầu không có bộ lọc, là thứ web gọi mỗi lần mở.
  // Lưu cả các kiểu tìm kiếm thì ai cũng làm đầy Redis được bằng từ khóa bất kỳ
  findForShop(query: QueryProductsDto): Promise<ProductPaginationResponseDto> {
    const { page, limit, ...filters } = query;
    const isPlainFirstPage =
      Number(page ?? 1) === 1 &&
      Object.values(filters).every((value) => value === undefined);
    if (!isPlainFirstPage) return this.findAll(query);

    return readProductCache(this.cache, `limit-${Number(limit ?? 20)}`, () =>
      this.findAll(query),
    );
  }

  private async toDto(product: Product): Promise<ProductResponseDto> {
    const [dto] = await this.toDtos([product]);
    return dto;
  }

  // Gắn thêm giá, size, ảnh cho cả danh sách chỉ bằng 2 câu truy vấn.
  // Nếu hỏi riêng từng sản phẩm thì 100 sản phẩm tốn 200 câu (lỗi "N+1 query")
  private async toDtos(list: Product[]): Promise<ProductResponseDto[]> {
    if (list.length === 0) return [];
    const productId = In(list.map((product) => product.id));

    const [variants, images] = await Promise.all([
      this.variantRepo.find({
        where: { productId, isActive: true },
        order: { id: 'ASC' },
      }),
      this.imageRepo.find({
        where: { productId },
        order: { isPrimary: 'DESC', sortOrder: 'ASC', id: 'ASC' },
      }),
    ]);

    const rows = list.map((product) => ({
      ...product,
      variants: variants
        .filter((variant) => variant.productId === product.id)
        .map((variant) => ({ ...variant, inStock: variant.stockQuantity > 0 })),
      imageUrls: images
        .filter((image) => image.productId === product.id)
        .map((image) => image.mediaAsset.publicUrl),
    }));
    return plainToInstance(ProductResponseDto, rows, {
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
      // Mỗi áo chỉ có một mẫu, một đội, một mùa nên JOIN không làm nhân dòng,
      // dùng limit/offset được. skip/take thì TypeORM phải hỏi thêm một câu
      .offset((page - 1) * limit)
      .limit(limit);

    if (query.sort === 'name') {
      qb.orderBy('p.name', 'ASC');
    } else {
      qb.orderBy('p.isFeatured', 'DESC').addOrderBy('p.createdAt', 'DESC');
    }
    // Hai sản phẩm trùng tên hoặc trùng giờ tạo thì xếp theo id,
    // nếu không một sản phẩm có thể hiện ở cả hai trang
    qb.addOrderBy('p.id', 'DESC');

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
    if (query.search) qb.andWhere('p.name ILIKE :s', { s: `%${query.search}%` });

    // Hỏi hai câu cùng lúc: mỗi câu đi tới Supabase mất hơn 0,1 giây
    const [items, total] = await Promise.all([
      qb.getMany(),
      qb.clone().getCount(),
    ]);
    return { items: await this.toDtos(items), total, page, limit };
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
