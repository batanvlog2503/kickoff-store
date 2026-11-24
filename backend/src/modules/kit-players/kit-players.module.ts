import { Module } from '@nestjs/common';
import { KitPlayersService } from './kit-players.service.js';
import { KitPlayersController } from './kit-players.controller.js';
import { Player } from '../../entities/player.entity.js';
import { KitDesign } from '../../entities/kit-design.entity.js';
import { KitPlayer } from '../../entities/kit-player.entity.js';
import { TypeOrmModule } from '@nestjs/typeorm';

@Module({
  imports: [TypeOrmModule.forFeature([KitPlayer, KitDesign, Player])],
  controllers: [KitPlayersController],
  providers: [KitPlayersService],
  exports: [KitPlayersService],
})
export class KitPlayersModule {}
