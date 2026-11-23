import { Module } from '@nestjs/common';
import { PlayersService } from './players.service.js';
import { PlayersController } from './players.controller.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MediaAsset } from '../../entities/media-asset.entity.js';
import { Player } from '../../entities/player.entity.js';
import { MediaAssetsModule } from '../media-assets/media-assets.module.js';

@Module({
  imports: [TypeOrmModule.forFeature([MediaAsset, Player]), MediaAssetsModule],
  controllers: [PlayersController],
  providers: [PlayersService],
  exports :[PlayersService]
})
export class PlayersModule {}
