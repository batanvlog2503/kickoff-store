import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { plainToInstance } from 'class-transformer';
import { QueryFailedError, Repository } from 'typeorm';
import { Competition } from '../../entities/competition.entity.js';
import { MediaAsset } from '../../entities/media-asset.entity.js';
import { CompetitionType } from './enums/competition-type.enum.js';
import { CreateCompetitionDto } from './dto/create-competition.dto.js';
import { UpdateCompetitionDto } from './dto/update-competition.dto.js';
import { CompetitionResponseDto } from './dto/competition.response.dto.js';
import { TeamType } from './enums/team-type.enum.js';

@Injectable()
export class CompetitionsService {
  constructor(
    @InjectRepository(Competition)
    private readonly repo: Repository<Competition>,
    @InjectRepository(MediaAsset)
    private readonly assetRepo: Repository<MediaAsset>,
  ) {}

  private toDto(c: Competition): CompetitionResponseDto {
    return plainToInstance(CompetitionResponseDto, c, {
      excludeExtraneousValues: true,
    });
  }

  private toDtos(list: Competition[]): CompetitionResponseDto[] {
    return plainToInstance(CompetitionResponseDto, list, {
      excludeExtraneousValues: true,
    });
  }

  private isDuplicate(error: unknown): boolean {
    return (
      error instanceof QueryFailedError &&
      (error.driverError as { code?: string })?.code === 'ER_DUP_ENTRY'
    );
  }

  private async assertAssetExists(id?: string | null) {
    if (!id) return;
    const exists = await this.assetRepo.exists({ where: { id } });
    if (!exists) throw new BadRequestException('logoAssetId không tồn tại');
  }

  private async getEntity(id: string): Promise<Competition> {
    const c = await this.repo.findOne({ where: { id } });
    if (!c) throw new NotFoundException('Không tìm thấy giải đấu');
    return c;
  }

  async findAll(
    filter: {
      type?: CompetitionType;
      teamType?: TeamType;
      activeOnly?: boolean;
    } = {},
  ) {
    const list = await this.repo.find({
      where: {
        ...(filter.type && { competitionType: filter.type }),
        ...(filter.teamType && { teamType: filter.teamType }),
        ...(filter.activeOnly && { isActive: true }),
      },
      order: { name: 'ASC' },
    });
    return this.toDtos(list);
  }

  async findOne(id: string) {
    return this.toDto(await this.getEntity(id));
  }

  async findBySlug(slug: string) {
    const c = await this.repo.findOne({ where: { slug } });
    if (!c) throw new NotFoundException('Không tìm thấy giải đấu');
    return this.toDto(c);
  }

  async create(dto: CreateCompetitionDto) {
    await this.assertAssetExists(dto.logoAssetId);
    try {
      const { logoAssetId, ...rest } = dto;
      const c = this.repo.create({
        ...rest,
        logoAsset: logoAssetId ? ({ id: logoAssetId } as MediaAsset) : null,
      });
      const saved = await this.repo.save(c);
      return this.toDto(await this.getEntity(saved.id));
    } catch (error) {
      if (this.isDuplicate(error)) {
        throw new ConflictException(`Slug "${dto.slug}" đã tồn tại`);
      }
      throw error;
    }
  }

  async update(id: string, dto: UpdateCompetitionDto) {
    const c = await this.getEntity(id);
    const { logoAssetId, ...rest } = dto;
    Object.assign(c, rest);

    if (logoAssetId !== undefined) {
      await this.assertAssetExists(logoAssetId);
      c.logoAsset = logoAssetId ? ({ id: logoAssetId } as MediaAsset) : null;
    }

    try {
      await this.repo.save(c);
      return this.toDto(await this.getEntity(id));
    } catch (error) {
      if (this.isDuplicate(error)) {
        throw new ConflictException(`Slug "${dto.slug}" đã tồn tại`);
      }
      throw error;
    }
  }

  async remove(id: string) {
    const c = await this.getEntity(id);
    try {
      await this.repo.remove(c);
    } catch (error) {
      if (error instanceof QueryFailedError) {
        throw new ConflictException(
          'Giải đấu đang được sử dụng, hãy ẩn thay vì xóa',
        );
      }
      throw error;
    }
  }
}
