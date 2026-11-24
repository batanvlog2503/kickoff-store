import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { plainToInstance } from 'class-transformer';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { PlayerImage } from '../../entities/player-image.entity.js';
import { Player } from '../../entities/player.entity.js';
import { MediaAsset } from '../../entities/media-asset.entity.js';
import { CreatePlayerImageDto } from './dto/create-player-image.dto.js';
import { UpdatePlayerImageDto } from './dto/update-player-image.dto.js';
import { PlayerImageResponseDto } from './dto/player-image.response.dto.js';
import { PlayerImagesByPlayerResponseDto } from './dto/player-image-by-player.response.dto.js';

@Injectable()
export class PlayerImagesService {
  constructor(
    @InjectRepository(PlayerImage)
    private readonly repo: Repository<PlayerImage>,
    @InjectRepository(Player) private readonly playerRepo: Repository<Player>,
    private readonly dataSource: DataSource,
  ) {}

  private toDto(i: PlayerImage): PlayerImageResponseDto {
    return plainToInstance(PlayerImageResponseDto, i, {
      excludeExtraneousValues: true,
    });
  }

  private toDtos(list: PlayerImage[]): PlayerImageResponseDto[] {
    return plainToInstance(PlayerImageResponseDto, list, {
      excludeExtraneousValues: true,
    });
  }

  private async checkPlayerExists(playerId: string): Promise<void> {
    const result = await this.playerRepo.exists({ where: { id: playerId } });
    if (!result) {
      throw new NotFoundException('Không tìm thấy cầu thủ');
    }
  }

  // Gỡ primary cũ rồi đồng bộ players.portrait_asset_id, chạy trong transaction của nơi gọi
  private async makePrimary(manager: EntityManager, image: PlayerImage) {
    // reset mọi ảnh thành false
    await manager.update(
      PlayerImage,
      { playerId: image.playerId },
      { isPrimary: false },
    );
    // update ảnh tạo là true
    await manager.update(PlayerImage, { id: image.id }, { isPrimary: true });
    await manager.update(
      Player,
      { id: image.playerId },
      { portraitAsset: { id: image.mediaAssetId } as MediaAsset },
    );
    // đặt asset vừa chọn làm ảnh đại diện của cầu thủ
  }

  async findByPlayer(
    playerId: string,
  ): Promise<PlayerImagesByPlayerResponseDto> {
    const player = await this.playerRepo.findOne({ where: { id: playerId } });
    if (!player) throw new NotFoundException('Không tìm thấy cầu thủ');

    const images = await this.repo.find({
      where: { playerId },
      order: { sortOrder: 'ASC', id: 'ASC' },
    });

    return plainToInstance(
      PlayerImagesByPlayerResponseDto,
      { player, images },
      { excludeExtraneousValues: true },
    );
  }

  async create(playerId: string, dto: CreatePlayerImageDto) {
    await this.checkPlayerExists(playerId); // kiểm tra tồn tại player

    if (!dto.mediaAssetId) {
      throw new BadRequestException('mediaAssetId không tồn tại');
    }
    const assetExists = await this.dataSource
      .getRepository(MediaAsset)
      .exists({ where: { id: dto.mediaAssetId } });
    if (!assetExists) {
      throw new BadRequestException('mediaAsset không tồn tại');
    }

    const id = await this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(PlayerImage); // sử dụng repo playerImage

      const count = await repo.count({ where: { playerId } });
      // Ảnh đầu tiên của cầu thủ luôn là primary
      const wantPrimary = count === 0 || dto.isPrimary === true;
      // check xem nếu count = 0 là chưa có ảnh nào thì đây là ảnh chính
      // hoặc muốn đây là ảnh chính từ dto,isPrimary

      const mediaAsset = await manager
        .getRepository(MediaAsset)
        .findOneByOrFail({
          id: dto.mediaAssetId,
        });
      const savedImage = await repo.save(
        repo.create({
          playerId,
          mediaAsset,
          imageType: dto.imageType,
          sortOrder: count,
          isPrimary: false,
        }),
      );

      if (wantPrimary) await this.makePrimary(manager, savedImage);
      return savedImage.id;
    });

    return this.toDto(await this.getEntityById(id));
  }

  async update(id: string, dto: UpdatePlayerImageDto) {
    const image = await this.getEntityById(id);

    // nghĩa là cho ảnh khác làm primary chứ không được primary của cái này
    if (dto.isPrimary === false && image.isPrimary) {
      throw new BadRequestException(
        'Hãy chọn ảnh khác làm primary thay vì bỏ primary của ảnh này',
      );
    }

    await this.dataSource.transaction(async (manager) => {
      const { isPrimary, ...rest } = dto;
      // cập nhật cái update player thông qua id kia
      if (Object.keys(rest).length > 0) {
        // trả về mảng keys
        await manager.update(PlayerImage, { id }, rest);
      }

      // sau đó nếu muốn cho ảnh đó làm primary thì phải makePrimary
      if (isPrimary === true && !image.isPrimary) {
        await this.makePrimary(manager, image);
      }
    });

    return this.toDto(await this.getEntityById(id));
  }

  async remove(id: string) {
    const image = await this.getEntityById(id);

    await this.dataSource.transaction(async (manager) => {
      await manager.delete(PlayerImage, { id });

      // Xóa ảnh primary thì chuyển primary sang ảnh còn lại, hoặc xóa portrait nếu hết ảnh
      if (image.isPrimary) {
        const nextImage = await manager.findOne(PlayerImage, {
          where: { playerId: image.playerId },
          order: { sortOrder: 'ASC', id: 'ASC' },
        });
        if (nextImage) {
          await this.makePrimary(manager, nextImage);
        } else {
          // nếu không có ảnh thì update cho player có portraitAsset: null
          await manager.update(
            Player,
            { id: image.playerId },
            { portraitAsset: null },
          );
        }
      }
    });
  }

  private async getEntityById(id: string): Promise<PlayerImage> {
    const image = await this.repo.findOne({
      where: { id },
    });
    if (!image) throw new NotFoundException('Không tìm thấy ảnh cầu thủ');
    return image;
  }
}
