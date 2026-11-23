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


@Injectable()
export class CompetitionsService {
  constructor(
    @InjectRepository(Competition)
    private readonly repo: Repository<Competition>,
    @InjectRepository(MediaAsset)
    private readonly assetRepo: Repository<MediaAsset>,
  ) {}

  private toDto(result: Competition): CompetitionResponseDto {
    return plainToInstance(CompetitionResponseDto, result, {
      excludeExtraneousValues: true,
    });
  }

  private toDtos(result: Competition[]): CompetitionResponseDto[] {
    return plainToInstance(CompetitionResponseDto, result, {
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

  private async getEntityById(id: string): Promise<Competition> {
    const competition = await this.repo.findOne({ where: { id } });
    if (!competition) throw new NotFoundException('Không tìm thấy giải đấu');
    return competition;
  }

  async findAll(
    filter: {
      type?: CompetitionType;

      activeOnly?: boolean;
    } = {},
  ) {
    const list = await this.repo.find({
      where: {
        ...(filter.type && { competitionType: filter.type }),

        ...(filter.activeOnly && { isActive: true }),
      },
      order: { name: 'ASC' },
    });
    return this.toDtos(list);
  }

  async findOne(id: string) {
    const result = await this.getEntityById(id);
    return this.toDto(result);
  }

  async findBySlug(slug: string) {
    const c = await this.repo.findOne({ where: { slug } });
    if (!c) throw new NotFoundException('Không tìm thấy giải đấu');
    return this.toDto(c);
  }

  async create(dto: CreateCompetitionDto): Promise<CompetitionResponseDto> {
    // check tồn tại logoAssetId không
    await this.assertAssetExists(dto.logoAssetId);
    try {
      const { logoAssetId, ...rest } = dto;

      const logo = logoAssetId
        ? await this.assetRepo.findOne({ where: { id: logoAssetId } })
        : null;

      if (logoAssetId && !logo)
        throw new BadRequestException('logoAssetId không tồn tại');

      const c = this.repo.create({
        ...rest,
        logoAsset: logo,
      });
      const saved = await this.repo.save(c);

      return this.toDto(await this.getEntityById(saved.id));
    } catch (error) {
      if (this.isDuplicate(error)) {
        throw new ConflictException(`Slug "${dto.slug}" đã tồn tại`);
      }
      throw error;
    }
  }

  async update(
    id: string,
    dto: UpdateCompetitionDto,
  ): Promise<CompetitionResponseDto> {
    const competition = await this.getEntityById(id);
    const { logoAssetId, ...rest } = dto;
    Object.assign(competition, rest); // ghi đè rest vào trong competition

    let logo = undefined;
    if (logoAssetId !== undefined) {
      await this.assertAssetExists(logoAssetId);
      logo = logoAssetId
        ? await this.assetRepo.findOne({ where: { id: logoAssetId } })
        : null;

      if (logoAssetId && !logo)
        throw new BadRequestException('logoAssetId không tồn tại');
    }

    try {
      const c = this.repo.create({
        ...rest,
        logoAsset: logo,
      });
      await this.repo.save(c);
      return this.toDto(await this.getEntityById(id));
    } catch (error) {
      if (this.isDuplicate(error)) {
        throw new ConflictException(`Slug "${dto.slug}" đã tồn tại`);
      }
      throw error;
    }
  }

  async remove(id: string) {
    const competition = await this.getEntityById(id);
    try {
      await this.repo.remove(competition);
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

// Hai kiểu throw
// 1. throw new ConflictException(...): lỗi bạn đã dự đoán

// Đây là lỗi do client gây ra và bạn biết chính xác nguyên nhân: slug bị trùng. Bạn đổi nó thành một lỗi HTTP có ý nghĩa:

// Status 409 (đúng ngữ nghĩa "xung đột dữ liệu").
// Thông báo rõ ràng cho người dùng: Slug "premier-league" đã tồn tại.

// Nếu không đổi, client nhận 500 Internal Server Error kèm thông báo chung chung, và họ không biết mình sai ở đâu.

// 2. throw error: lỗi bạn chưa lường trước

// Đây là ném lại nguyên lỗi gốc, không đổi gì. Dùng cho mọi lỗi còn lại: mất kết nối MySQL, lỗi cú pháp SQL, bug trong code...

// Bạn không nên biến chúng thành thông báo "slug đã tồn tại", vì đó là nói dối. Ném lại để AllExceptionsFilter ghi log đầy đủ stack trace và trả 500. Nhờ đó bạn mới debug được.

// So sánh
// 	throw new XxxException(...)	throw error
// Khi nào	Biết chắc nguyên nhân	Không biết nguyên nhân
// Lỗi của ai	Thường do client	Thường do server/bug
// Status	400, 404, 409...	500
// Thông báo	Rõ, thân thiện	Chung chung, chi tiết chỉ nằm trong log

// remove: phải load trước
// const team = await this.repo.findOne({ where: { id } });
// if (!team) throw new NotFoundException('Không tìm thấy đội bóng');
// await this.repo.remove(team);

// // delete: một câu, kiểm tra bằng affected
// const result = await this.repo.delete(id);
// if (result.affected === 0) throw new NotFoundException('Không tìm thấy đội bóng');
