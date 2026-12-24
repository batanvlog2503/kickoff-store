import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { plainToInstance } from 'class-transformer';
import { DataSource, Repository } from 'typeorm';
import { CartItem } from '../../entities/cart-item.entity.js';
import { CustomDesign } from '../../entities/custom-design.entity.js';
import { DesignResponseDto } from './dto/design.response.dto.js';
import { SaveDesignDto } from './dto/save-design.dto.js';

const MAX_DESIGNS = 50; // mỗi khách, để không ai làm đầy database

@Injectable()
export class CustomDesignsService {
  constructor(
    @InjectRepository(CustomDesign)
    private readonly designRepo: Repository<CustomDesign>,
    private readonly dataSource: DataSource,
  ) {}

  async findMine(userId: string): Promise<DesignResponseDto[]> {
    const designs = await this.designRepo.find({
      where: { userId },
      order: { id: 'DESC' },
    });
    return designs.map((design) => this.toDto(design));
  }

  async create(userId: string, dto: SaveDesignDto): Promise<DesignResponseDto> {
    if ((await this.designRepo.count({ where: { userId } })) >= MAX_DESIGNS) {
      throw new BadRequestException(
        `Bạn chỉ lưu được ${MAX_DESIGNS} thiết kế, hãy xóa bớt`,
      );
    }
    const design = this.designRepo.create({ userId, ...this.normalize(dto) });
    return this.toDto(await this.designRepo.save(design));
  }

  async update(
    userId: string,
    id: string,
    dto: SaveDesignDto,
  ): Promise<DesignResponseDto> {
    const design = await this.getMine(userId, id);
    Object.assign(design, this.normalize(dto));
    return this.toDto(await this.designRepo.save(design));
  }

  // Áo đang nằm trong giỏ mà mất thiết kế thì không biết in gì, nên xóa khỏi giỏ luôn.
  // Đơn đã đặt không bị ảnh hưởng vì đơn giữ bản sao riêng
  async remove(userId: string, id: string): Promise<void> {
    await this.getMine(userId, id);
    await this.dataSource.transaction(async (manager) => {
      await manager.delete(CartItem, { customDesignId: id });
      await manager.delete(CustomDesign, { id, userId });
    });
  }

  // Tìm theo cả userId để không ai xem được thiết kế của người khác
  private async getMine(userId: string, id: string): Promise<CustomDesign> {
    const design = await this.designRepo.findOne({ where: { id, userId } });
    if (!design) throw new NotFoundException('Không tìm thấy thiết kế');
    return design;
  }

  private normalize(dto: SaveDesignDto) {
    return {
      designName: dto.designName.trim(),
      pattern: dto.pattern,
      bodyColor: dto.bodyColor.toLowerCase(),
      accentColor: dto.accentColor.toLowerCase(),
      sleeveColor: dto.sleeveColor.toLowerCase(),
      customName: (dto.customName ?? '').trim().toUpperCase(),
      customNumber: dto.customNumber ?? '',
    };
  }

  private toDto(design: CustomDesign): DesignResponseDto {
    return plainToInstance(DesignResponseDto, design, {
      excludeExtraneousValues: true,
    });
  }
}
