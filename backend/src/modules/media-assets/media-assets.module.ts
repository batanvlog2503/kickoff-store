import { Module } from '@nestjs/common';
import { MediaAssetsService } from './media-assets.service.js';
import { MediaAssetsController } from './media-assets.controller.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MediaAsset } from '../../entities/media-asset.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([MediaAsset])],
  controllers: [MediaAssetsController],
  providers: [MediaAssetsService],

  exports: [MediaAssetsService],
})
export class MediaAssetsModule {}
