import { Module } from '@nestjs/common';
import { PlayerImagesService } from './player-images.service.js';
import { PlayerImagesController } from './player-images.controller.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PlayerImage } from '../../entities/player-image.entity.js';
import { Player } from '../../entities/player.entity.js';
import { MediaAsset } from '../../entities/media-asset.entity.js';

@Module({
    imports: [TypeOrmModule.forFeature([PlayerImage, Player, MediaAsset])],
  controllers: [PlayerImagesController],
  providers: [PlayerImagesService],
  exports :[PlayerImagesService]
})
export class PlayerImagesModule {}
