import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { plainToInstance } from 'class-transformer';
import { In, QueryFailedError, Repository } from 'typeorm';
import { Team } from '../../entities/team.entity.js';
import { MediaAsset } from '../../entities/media-asset.entity.js';
import { CreateTeamDto } from './dto/create-team.dto.js';
import { UpdateTeamDto } from './dto/update-team.dto.js';
import { QueryTeamsDto } from './dto/query-teams.dto.js';
import {
  TeamPaginationResponseDto,
  TeamResponseDto,
} from './dto/team.response.dto.js';

@Injectable()
export class TeamsService {
  constructor(
    @InjectRepository(Team) private readonly repo: Repository<Team>,
    @InjectRepository(MediaAsset)
    private readonly assetRepo: Repository<MediaAsset>,
  ) {}

  private toDto(team: Team): TeamResponseDto {
    return plainToInstance(TeamResponseDto, team, {
      excludeExtraneousValues: true,
    });
  }

  private toDtos(list: Team[]): TeamResponseDto[] {
    return plainToInstance(TeamResponseDto, list, {
      excludeExtraneousValues: true,
    });
  }

  private isDuplicate(error: unknown): boolean {
    return (
      error instanceof QueryFailedError &&
      (error.driverError as { code?: string })?.code === 'ER_DUP_ENTRY'
    );
  }

  // check id của asset và banner tồn tại
  private async assertAssetsExist(
    logoAssetId?: string | null,
    bannerAssetId?: string | null,
  ) {
    // Bước 1: gom các id thật sự có giá trị
    const ids: string[] = [];
    if (logoAssetId) ids.push(logoAssetId);
    if (bannerAssetId) ids.push(bannerAssetId);

    // Bước 2: không có id nào thì khỏi kiểm tra
    if (ids.length === 0) return; // vì 2 cái id này có thể null nên không cần thiết

    // Bước 3: bỏ id trùng nhau
    const uniqueIds = [...new Set(ids)];

    // Bước 4: đếm xem trong DB có bao nhiêu id trong danh sách
    const found = await this.assetRepo.count({ where: { id: In(uniqueIds) } });

    // Bước 5: đếm được ít hơn số id gửi lên thì có id không tồn tại
    if (found !== uniqueIds.length) {
      throw new BadRequestException(
        'logoAssetId hoặc bannerAssetId không tồn tại',
      );
    }
  }

  private async asAsset(id?: string | null): Promise<MediaAsset | null> {
    return id ? await this.assetRepo.findOne({ where: { id } }) : null;
  }

  private async getEntityById(id: string): Promise<Team> {
    const team = await this.repo.findOne({ where: { id } });
    if (!team) throw new NotFoundException('Không tìm thấy đội bóng');
    return team;
  }

  async findAll(
    query: QueryTeamsDto,
    activeOnly = true,
  ): Promise<TeamPaginationResponseDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const qb = this.repo
      .createQueryBuilder('t')
      .leftJoinAndSelect('t.logoAsset', 'logo')
      .leftJoinAndSelect('t.bannerAsset', 'banner')
      .orderBy('t.name', 'ASC')
      .skip((page - 1) * limit)
      .take(limit);

    if (activeOnly) {
      qb.andWhere('t.isActive = :active', { active: true });
    }
    if (query.teamType) {
      qb.andWhere('t.teamType = :type', { type: query.teamType });
    }

    if (query.search) {
      qb.andWhere('t.name LIKE :s', { s: `%${query.search}%` });
    }

    const [items, total] = await qb.getManyAndCount();
    // trả về Team[] and total tổng số đội
    return { items: this.toDtos(items), total, page, limit };
  }

  async findOne(id: string) {
    return this.toDto(await this.getEntityById(id));
  }

  async findBySlug(slug: string) {
    const team = await this.repo.findOne({ where: { slug } });
    if (!team) throw new NotFoundException('Không tìm thấy đội bóng');
    return this.toDto(team);
  }

  async create(dto: CreateTeamDto) {
    await this.assertAssetsExist(dto.logoAssetId, dto.bannerAssetId);
    const { logoAssetId, bannerAssetId, ...rest } = dto;

    try {
      const logoAsset = await this.asAsset(logoAssetId);
      const bannerAsset = await this.asAsset(bannerAssetId);

      const saved = await this.repo.save(
        // đã lưu
        this.repo.create({
          ...rest,
          logoAsset: logoAsset,
          bannerAsset: bannerAsset,
        }),
      );
      return this.toDto(await this.getEntityById(saved.id));
    } catch (error) {
      if (this.isDuplicate(error)) {
        throw new ConflictException(`Slug "${dto.slug}" đã tồn tại`);
      }
      throw error;
    }
  }

  async update(id: string, dto: UpdateTeamDto): Promise<TeamResponseDto> {
    const team = await this.getEntityById(id);
    const { logoAssetId, bannerAssetId, ...rest } = dto;
    Object.assign(team, rest); // truyefefn rest và team

    await this.assertAssetsExist(logoAssetId, bannerAssetId);
    if (logoAssetId !== undefined) {
      team.logoAsset = await this.asAsset(logoAssetId);
    }
    if (bannerAssetId !== undefined) {
      team.bannerAsset = await this.asAsset(bannerAssetId);
    }

    try {
      await this.repo.save(team);
      return this.toDto(await this.getEntityById(id));
    } catch (error) {
      if (this.isDuplicate(error)) {
        throw new ConflictException(`Slug "${dto.slug}" đã tồn tại`);
      }
      throw error;
    }
  }

  async remove(id: string) {
    const team = await this.getEntityById(id);
    try {
      await this.repo.remove(team);
    } catch (error) {
      if (error instanceof QueryFailedError) {
        throw new ConflictException(
          'Đội bóng đang được sử dụng, hãy ẩn thay vì xóa',
        );
      }
      throw error;
    }
  }
}
