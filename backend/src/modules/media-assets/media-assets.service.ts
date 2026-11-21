import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { plainToInstance } from 'class-transformer';
import { unlink } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { DataSource, QueryFailedError, Repository } from 'typeorm';
import { MediaAsset } from '../../entities/media-asset.entity.js';
import { MediaAssetResponseDto } from './dto/media-asset.response.dto.js';

const UPLOAD_ROOT = join(process.cwd(), 'uploads');

@Injectable()
export class MediaAssetsService {
  constructor(
    @InjectRepository(MediaAsset)
    private readonly assetRepo: Repository<MediaAsset>,
    private readonly dataSource: DataSource,
    private readonly config: ConfigService,
  ) {}

  private toResponse<T extends MediaAsset | MediaAsset[]>(data: T) {
    return plainToInstance(MediaAssetResponseDto, data, {
      excludeExtraneousValues: true,
    });
  }

  // Tất cả file lưu thành công, hoặc không file nào được lưu
  async createMany(files: Express.Multer.File[], userId: string) {
    const baseUrl = this.config.get<string>('APP_URL', 'http://localhost:3000');

    try {
      const saved = await this.dataSource.transaction(async (manager) => {
        const repo = manager.getRepository(MediaAsset);
        const result: MediaAsset[] = [];

        for (const file of files) {
          // Ví dụ: products/<uuid>.jpg (luôn dùng dấu /)
          const storageKey = relative(UPLOAD_ROOT, file.path)
            .split(sep)
            .join('/');

          const asset = repo.create({
            storageKey,
            publicUrl: `${baseUrl}/uploads/${storageKey}`,
            originalFilename: file.originalname,
            mimeType: file.mimetype,
            fileSize: file.size,
            uploadedBy: { id: userId },
          });
          result.push(await repo.save(asset));
        }
        return result;
      });

      return this.toResponse(saved);
    } catch (error) {
      // DB lỗi thì xóa toàn bộ file vừa ghi để không sinh file mồ côi
      await Promise.all(
        files.map((f) => unlink(f.path).catch(() => undefined)),
      );
      throw error;
    }
  }

  async findAll(page = 1, limit = 20) {
    const [items, total] = await this.assetRepo.findAndCount({
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { items: this.toResponse(items), total, page, limit };
  }

  async findOne(id: string) {
    const asset = await this.assetRepo.findOne({ where: { id } });
    if (!asset) throw new NotFoundException('Media asset not found');
    return this.toResponse(asset);
  }

  async remove(id: string) {
    const asset = await this.assetRepo.findOne({ where: { id } });
    if (!asset) throw new NotFoundException('Media asset not found');

    try {
      await this.assetRepo.remove(asset);
    } catch (error) {
      // FK từ kit_images, product_images... đang trỏ vào ảnh này
      if (error instanceof QueryFailedError) {
        throw new ConflictException('Ảnh đang được sử dụng, không thể xóa');
      }
      throw error;
    }

    await unlink(join(UPLOAD_ROOT, asset.storageKey)).catch(() => undefined);
    return { deleted: true };
  }
}
