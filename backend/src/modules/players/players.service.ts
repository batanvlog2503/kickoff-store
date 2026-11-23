import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { plainToInstance } from 'class-transformer';
import { QueryFailedError, Repository } from 'typeorm';
import { Player } from '../../entities/player.entity.js';
import { MediaAsset } from '../../entities/media-asset.entity.js';
import { CreatePlayerDto } from './dto/create-player.dto.js';
import { UpdatePlayerDto } from './dto/update-player.dto.js';
import { QueryPlayersDto } from './dto/query-players.dto.js';
import {
  PlayerPaginationResponseDto,
  PlayerResponseDto,
} from './dto/player.response.dto.js';

@Injectable()
export class PlayersService {
  constructor(
    @InjectRepository(Player) private readonly repo: Repository<Player>,
    @InjectRepository(MediaAsset)
    private readonly assetRepo: Repository<MediaAsset>,
  ) {}

  private toDto(player: Player): PlayerResponseDto {
    return plainToInstance(PlayerResponseDto, player, {
      excludeExtraneousValues: true,
    });
  }

  private toDtos(list: Player[]): PlayerResponseDto[] {
    return plainToInstance(PlayerResponseDto, list, {
      excludeExtraneousValues: true,
    });
  }

  private isDuplicate(error: unknown): boolean {
    return (
      error instanceof QueryFailedError &&
      (error.driverError as { code?: string })?.code === 'ER_DUP_ENTRY'
    );
  }

  private async assertAssetExists(id?: string | null): Promise<void> {
    if (!id) return;

    const result = await this.assetRepo.exists({ where: { id } });
    if (!result) {
      throw new BadRequestException('portraitAssetId không tồn tại');
    }
  }

  private assertBirthDate(date?: string | null): void {
    if (date && new Date(date) > new Date()) {
      throw new BadRequestException('dateOfBirth không được ở tương lai');
    }
  }

  private async getEntityById(id: string): Promise<Player> {
    const player = await this.repo.findOne({ where: { id } });
    if (!player) throw new NotFoundException('Không tìm thấy cầu thủ');
    return player;
  }

  async findAll(query: QueryPlayersDto): Promise<PlayerPaginationResponseDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20; // tối đa 20

    const qb = this.repo
      .createQueryBuilder('p')
      .leftJoinAndSelect('p.portraitAsset', 'portrait')
      .orderBy('p.fullName', 'ASC') // giảm theo tên
      .skip((page - 1) * limit)
      .take(limit);

    if (query.search)
      qb.andWhere('p.fullName LIKE :s', { s: `%${query.search}%` });
    if (query.nationality)
      qb.andWhere('p.nationality = :n', { n: query.nationality });

    const [items, total] = await qb.getManyAndCount();
    return { items: this.toDtos(items), total, page, limit };
  }

  async findOne(id: string) {
    return this.toDto(await this.getEntityById(id));
  }

  async findBySlug(slug: string) {
    const player = await this.repo.findOne({ where: { slug } });
    if (!player) throw new NotFoundException('Không tìm thấy cầu thủ');
    return this.toDto(player);
  }

  async create(dto: CreatePlayerDto) {
    this.assertBirthDate(dto.dateOfBirth);
    await this.assertAssetExists(dto.portraitAssetId);
    const { portraitAssetId, ...rest } = dto;

    try {
      const portraitAsset: MediaAsset | null = await this.assetRepo.findOne({
        where: { id: portraitAssetId },
      });

      const saved = await this.repo.save(
        this.repo.create({
          ...rest,
          portraitAsset: portraitAsset,
        }),
      );

      const result = await this.getEntityById(saved.id);
      return this.toDto(result);
    } catch (error) {
      if (this.isDuplicate(error)) {
        throw new ConflictException(`Slug "${dto.slug}" đã tồn tại`);
      }
      throw error;
    }
  }

  async update(id: string, dto: UpdatePlayerDto): Promise<PlayerResponseDto> {
    const player = await this.getEntityById(id);
    const { portraitAssetId, ...rest } = dto;

    this.assertBirthDate(rest.dateOfBirth);
    Object.assign(player, rest);

    if (portraitAssetId !== undefined) {
      await this.assertAssetExists(portraitAssetId);

      const portrait: MediaAsset | null = await this.assetRepo.findOne({
        where: { id: portraitAssetId },
      });
      player.portraitAsset = portrait;
    }

    try {
      await this.repo.save(player);
      return this.toDto(await this.getEntityById(id));
    } catch (error) {
      if (this.isDuplicate(error)) {
        throw new ConflictException(`Slug "${dto.slug}" đã tồn tại`);
      }
      throw error;
    }
  }

  async remove(id: string) {
    const player = await this.getEntityById(id);
    await this.repo.remove(player);
  }
}
