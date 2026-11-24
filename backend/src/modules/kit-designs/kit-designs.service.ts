import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { plainToInstance } from 'class-transformer';
import { QueryFailedError, Repository } from 'typeorm';
import { KitDesign } from '../../entities/kit-design.entity.js';
import { Team } from '../../entities/team.entity.js';
import { Season } from '../../entities/season.entity.js';
import { Competition } from '../../entities/competition.entity.js';
import { CreateKitDesignDto } from './dto/create-kit-design.dto.js';
import { UpdateKitDesignDto } from './dto/update-kit-design.dto.js';
import { QueryKitDesignsDto } from './dto/query-kit-designs.dto.js';
import {
  KitDesignPaginationResponseDto,
  KitDesignResponseDto,
} from './dto/kit-design.response.dto.js';

@Injectable()
export class KitDesignsService {
  constructor(
    @InjectRepository(KitDesign) private readonly repo: Repository<KitDesign>,
    @InjectRepository(Team) private readonly teamRepo: Repository<Team>,
    @InjectRepository(Season) private readonly seasonRepo: Repository<Season>,
    @InjectRepository(Competition)
    private readonly competitionRepo: Repository<Competition>,
  ) {}

  private toDto(k: KitDesign): KitDesignResponseDto {
    return plainToInstance(KitDesignResponseDto, k, {
      excludeExtraneousValues: true,
    });
  }

  private toDtos(list: KitDesign[]): KitDesignResponseDto[] {
    return plainToInstance(KitDesignResponseDto, list, {
      excludeExtraneousValues: true,
    });
  }

  //errorCode chỉ đọc mã lỗi MySQL từ một lỗi bất kỳ. Không ném gì, chỉ trả về chuỗi (hoặc undefined).
  private errorCode(error: unknown): string | undefined {
    return error instanceof QueryFailedError
      ? (error.driverError as { code?: string })?.code
      : undefined;
  }

  //   Trùng UNIQUE	'ER_DUP_ENTRY'
  // FK chặn xóa	'ER_ROW_IS_REFERENCED_2'

  private async getEntity(id: string): Promise<KitDesign> {
    const kit = await this.repo.findOne({ where: { id } });
    if (!kit) throw new NotFoundException('Không tìm thấy mẫu áo');
    return kit;
  }

  // Kiểm tra các id tham chiếu và đồng bộ loại đội với loại giải

  // kiểm tra các loại id xem có tồn tại không thôi để tránh lặp lại
  private async resolveRefs(
    teamId: string,
    seasonId?: string | null,
    competitionId?: string | null,
  ) {
    const team = await this.teamRepo.findOne({ where: { id: teamId } });
    if (!team) throw new BadRequestException('teamId không tồn tại');

    let season: Season | null = null;
    if (seasonId) {
      season = await this.seasonRepo.findOne({ where: { id: seasonId } });
      if (!season) throw new BadRequestException('seasonId không tồn tại');
    }

    let competition: Competition | null = null;
    if (competitionId) {
      competition = await this.competitionRepo.findOne({
        where: { id: competitionId },
      });
      if (!competition)
        throw new BadRequestException('competitionId không tồn tại');
    }

    return { team, season, competition };
  }

  //   quyết định phải làm gì với lỗi. Nó dùng errorCode để kiểm tra, rồi ném 409 hoặc ném lại lỗi gốc.
  // chỉ cần truyền vào conflict error, và slug
  private conflict(error: unknown, slug?: string): never {
    if (this.errorCode(error) === 'ER_DUP_ENTRY') {
      throw new ConflictException(
        `Slug "${slug}" hoặc tổ hợp đội/mùa/loại áo đã tồn tại`,
      );
    }
    throw error;
  }

  async findAll(
    query: QueryKitDesignsDto,
    publishedOnly = true,
  ): Promise<KitDesignPaginationResponseDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const qb = this.repo
      .createQueryBuilder('k') // tạo query builder
      .leftJoinAndSelect('k.team', 'team')
      .leftJoinAndSelect('team.logoAsset', 'teamLogo')
      .leftJoinAndSelect('k.season', 'season')
      .leftJoinAndSelect('k.competition', 'competition')
      .orderBy('season.startYear', 'DESC')
      .addOrderBy('team.name', 'ASC')
      .addOrderBy('k.kitType', 'ASC')
      .skip((page - 1) * limit)
      .take(limit);

    if (publishedOnly) {
      qb.andWhere('k.isPublished = :pub', { pub: true });
    }
    if (query.teamId) {
      qb.andWhere('k.teamId = :teamId', { teamId: query.teamId });
    }

    if (query.seasonId) {
      qb.andWhere('k.seasonId = :seasonId', { seasonId: query.seasonId });
    }

    if (query.competitionId) {
      qb.andWhere('k.competitionId = :cid', { cid: query.competitionId });
    }

    if (query.kitType) {
      qb.andWhere('k.kitType = :kt', { kt: query.kitType });
    }
    if (query.designType) {
      qb.andWhere('k.designType = :dt', { dt: query.designType });
    }

    if (query.search) {
      qb.andWhere('k.name LIKE :s', { s: `%${query.search}%` });
    }

    const [items, total] = await qb.getManyAndCount();
    return { items: this.toDtos(items), total, page, limit };
  }

  async findOne(
    id: string,
    publishedOnly = true,
  ): Promise<KitDesignResponseDto> {
    if (!id) {
      throw new NotFoundException('Id không tồn tại trong kit design');
    }
    const kit = await this.getEntity(id);
    if (publishedOnly && !kit.isPublished)
      throw new NotFoundException('Không tìm thấy mẫu áo');
    return this.toDto(kit);
  }

  async findBySlug(slug: string) {
    const kit = await this.repo.findOne({ where: { slug, isPublished: true } });
    if (!kit) throw new NotFoundException('Không tìm thấy mẫu áo');
    return this.toDto(kit);
  }

  async create(dto: CreateKitDesignDto): Promise<KitDesignResponseDto> {
    const { teamId, seasonId, competitionId, ...rest } = dto;
    const { team, season, competition } = await this.resolveRefs(
      teamId,
      seasonId,
      competitionId,
    );

    try {
      const saved = await this.repo.save(
        this.repo.create({ ...rest, team, season, competition }),
      );
      return this.toDto(await this.getEntity(saved.id));
    } catch (error) {
      this.conflict(error, dto.slug);
    }
  }

  async update(
    id: string,
    dto: UpdateKitDesignDto,
  ): Promise<KitDesignResponseDto> {
    const kit = await this.getEntity(id);
    const { teamId, seasonId, competitionId, ...rest } = dto;

    // Giá trị cuối cùng sau khi gộp với dữ liệu đang lưu
    const finalTeamId = teamId ?? kit.team.id; // bắt buộc
    const finalSeasonId =
      seasonId !== undefined ? seasonId : (kit.season?.id ?? null);
    const finalCompetitionId =
      competitionId !== undefined
        ? competitionId
        : (kit.competition?.id ?? null);

    // Kiểm tra tồn tại + đồng bộ teamType, trả về object đầy đủ
    const { team, season, competition } = await this.resolveRefs(
      finalTeamId,
      finalSeasonId,
      finalCompetitionId,
    );

    Object.assign(kit, rest);
    kit.team = team;
    kit.season = season;
    kit.competition = competition;

    try {
      await this.repo.save(kit);
      return this.toDto(await this.getEntity(id));
    } catch (error) {
      this.conflict(error, dto.slug);
    }
  }

  async remove(id: string) {
    const kit = await this.getEntity(id);
    try {
      await this.repo.remove(kit);
    } catch (error) {
      // có dòng khác đang trỏ tới dòng này
      if (this.errorCode(error) === 'ER_ROW_IS_REFERENCED_2') {
        throw new ConflictException(
          'Mẫu áo đang được sản phẩm sử dụng, hãy bỏ xuất bản thay vì xóa',
        );
      }
      throw error;
    }
  }
}
