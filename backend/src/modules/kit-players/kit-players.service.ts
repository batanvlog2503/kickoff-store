import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { plainToInstance } from 'class-transformer';
import { Repository } from 'typeorm';
import { KitPlayer } from '../../entities/kit-player.entity.js';
import { KitDesign } from '../../entities/kit-design.entity.js';
import { Player } from '../../entities/player.entity.js';
import { CreateKitPlayerDto } from './dto/create-kit-player.dto.js';
import { UpdateKitPlayerDto } from './dto/update-kit-player.dto.js';
import {
  KitPlayerResponseDto,
  KitPlayersByKitResponseDto,
} from './dto/kit-player.response.dto.js';
import { isDuplicateError } from '../../common/utils/db-error.util.js'; // looix duplicate

// bản chất là bản chung của player và kit_designs
@Injectable()
export class KitPlayersService {
  constructor(
    @InjectRepository(KitPlayer)
    private readonly kitPlayerRepo: Repository<KitPlayer>,
    @InjectRepository(KitDesign)
    private readonly kitDesignRepo: Repository<KitDesign>,
    @InjectRepository(Player) private readonly playerRepo: Repository<Player>,
  ) {}

  private toDto(k: KitPlayer): KitPlayerResponseDto {
    return plainToInstance(KitPlayerResponseDto, k, {
      excludeExtraneousValues: true,
    });
  }

  private async getKitDesign(
    kitDesignId: string,
    publishedOnly = false,
  ): Promise<KitDesign> {
    const kit = await this.kitDesignRepo.findOne({
      where: { id: kitDesignId },
    });
    if (!kit || (publishedOnly && !kit.isPublished)) {
      throw new NotFoundException('Không tìm thấy mẫu áo');
    }
    return kit;
  }

  private async getEntity(
    kitDesignId: string,
    playerId: string,
  ): Promise<KitPlayer> {

    if(!kitDesignId || !playerId){
        throw new NotFoundException("Không tồn tại kitdesignId hoặc playerId")
    }
    const KitPlayer = await this.kitPlayerRepo.findOne({
      where: { kitDesignId, playerId },
      relations: { player: true, kitDesign: true },
    });
    if (!KitPlayer) {
      throw new NotFoundException('Cầu thủ chưa được gắn với mẫu áo này');
    }

    return KitPlayer;
  }

  // Số áo không trùng trong cùng một mẫu áo
  private async assertShirtFree(
    kitDesignId: string,
    shirtNumber?: number | null,
    exceptPlayerId?: string,
  ) {
    if (shirtNumber == null) return;
    const existing = await this.kitPlayerRepo.findOne({
      where: { kitDesignId, shirtNumber },
    });

    // khi tạo số áo này mà đã tồn tại sô áo khác với kitDesign này thì loại
    if (existing && existing.playerId !== exceptPlayerId) {
      throw new ConflictException(
        `Số áo ${shirtNumber} đã có người dùng trong mẫu áo này`,
      );
    }
  }

  async findByKit(
    kitDesignId: string,
    publishedOnly = true,
  ): Promise<KitPlayersByKitResponseDto> {
    // trả veef danh sách cầu thủ sử dụng design kitDesignId n
    const kitDesign = await this.getKitDesign(kitDesignId, publishedOnly);
    const players = await this.kitPlayerRepo.find({
      where: { kitDesignId },
      order: { shirtNumber: 'ASC' },
    });
    return plainToInstance(
      KitPlayersByKitResponseDto,
      { kitDesign, players },
      { excludeExtraneousValues: true },
    );
  }

  async create(
    kitDesignId: string, // lấy từ params
    dto: CreateKitPlayerDto,
  ): Promise<KitPlayerResponseDto> {
    const kit = await this.getKitDesign(kitDesignId);
    const player = await this.playerRepo.findOne({
      where: { id: dto.playerId },
    });
    if (!player) {
      throw new BadRequestException('playerId không tồn tại');
    }

    await this.assertShirtFree(kitDesignId, dto.shirtNumber); // check tồn tại kitDesign và só áo khác

    try {
      await this.kitPlayerRepo.save(
        this.kitPlayerRepo.create({
          kitDesign: kit,
          player,
          shirtNumber: dto.shirtNumber ?? null,
          note: dto.note ?? null,
        }),
      );
    } catch (error) {
      // Khóa chính ghép bị trùng: cầu thủ đã gắn với mẫu áo này
      if (isDuplicateError(error)) {
        throw new ConflictException('Cầu thủ đã được gắn với mẫu áo này');
      }
      throw error;
    }

    return this.toDto(await this.getEntity(kitDesignId, dto.playerId));
  }

  async update(kitDesignId: string, playerId: string, dto: UpdateKitPlayerDto) :Promise<KitPlayerResponseDto>{
    const kitPlayer = await this.getEntity(kitDesignId, playerId);

    if (dto.shirtNumber !== undefined) {
      await this.assertShirtFree(kitDesignId, dto.shirtNumber, playerId); // check số áo
      kitPlayer.shirtNumber = dto.shirtNumber;
    }
    if (dto.note !== undefined) kitPlayer.note = dto.note;

    await this.kitPlayerRepo.save(kitPlayer);
    return this.toDto(await this.getEntity(kitDesignId, playerId));
  }

  async remove(kitDesignId: string, playerId: string) {
    const kitPlayer = await this.getEntity(kitDesignId, playerId);
    await this.kitPlayerRepo.remove(kitPlayer);
  }
}
