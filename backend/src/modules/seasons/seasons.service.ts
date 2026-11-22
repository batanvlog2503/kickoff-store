import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Season } from '../../entities/season.entity.js';
import { QueryFailedError, Repository } from 'typeorm';
import { plainToInstance } from 'class-transformer';
import { SeasonResponseDto } from './dto/season.response.dto.js';
import { CreateSeasonDto } from './dto/create-season.dto.js';
import { UpdateSeasonDto } from './dto/update-season.dto.js';

@Injectable()
export class SeasonsService {
  constructor(
    @InjectRepository(Season) private readonly seasonRepo: Repository<Season>,
  ) {}

  // T chỉ được phép là Season hoặc Season[]
  private toDto(season: Season): SeasonResponseDto {
    return plainToInstance(SeasonResponseDto, season, {
      excludeExtraneousValues: true,
    });
  }

  private toDtos(seasons: Season[]): SeasonResponseDto[] {
    return plainToInstance(SeasonResponseDto, seasons, {
      excludeExtraneousValues: true,
    });
  }

  private isDuplicate(error: unknown): boolean {
    return (
      error instanceof QueryFailedError &&
      (error.driverError as { code?: string })?.code === 'ER_DUP_ENTRY'
    );
  }
  private assertYear(startYear?: number | null, endYear?: number | null) {
    if (startYear != null && endYear != null && endYear < startYear) {
      throw new BadRequestException('endYear phải lớn hơn hoặc bằng startYear');
    }
  }
  async create(dto: CreateSeasonDto): Promise<SeasonResponseDto> {
    this.assertYear(dto.startYear, dto.endYear);

    try {
      const season = this.seasonRepo.create(dto);
      return this.toDto(await this.seasonRepo.save(season));
    } catch (error) {
      if (this.isDuplicate(error)) {
        throw new ConflictException(`Mùa giải "${dto.name}" đã tồn tại`);
      }
      throw error;
    }
  }

  async findAll(): Promise<SeasonResponseDto[]> {
    const seasons = await this.seasonRepo.find({
      order: { startYear: 'DESC', name: 'DESC' },
    });

    return this.toDtos(seasons);
  }

  async findById(id: string): Promise<SeasonResponseDto> {
    if (!id) {
      throw new NotFoundException('Không xác định được mùa giải nào');
    }

    const season = await this.seasonRepo.findOne({ where: { id } });

    if (!season) {
      throw new NotFoundException('Không tồn tại mùa này');
    }

    return this.toDto(season);
  }
  async update(id: string, dto: UpdateSeasonDto): Promise<SeasonResponseDto> {
    const season = await this.findById(id);
    Object.assign(season, dto);
    // Kiểm tra sau khi gộp, vì dto có thể chỉ gửi một trong hai năm
    this.assertYear(season.startYear, season.endYear);

    try {
      return this.toDto(await this.seasonRepo.save(season));
    } catch (error) {
      if (this.isDuplicate(error)) {
        throw new ConflictException(`Mùa giải "${dto.name}" đã tồn tại`);
      }
      throw error;
    }
  }

  async remove(id: string): Promise<string> {
    // remove: phải có entity
    const season = await this.seasonRepo.findOne({ where: { id } });
    if (!season) throw new NotFoundException('Season not found');
    await this.seasonRepo.remove(season);

    return 'Xóa thành công';
  }
}
