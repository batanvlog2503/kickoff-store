import { Module } from '@nestjs/common';
import { TeamsService } from './teams.service.js';
import { TeamsController } from './teams.controller.js';
import { TypeOrmModule } from '@nestjs/typeorm';

import { MediaAsset } from '../../entities/media-asset.entity.js';
import { Team } from '../../entities/team.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([Team, MediaAsset])],
  controllers: [TeamsController],
  providers: [TeamsService],
})
export class TeamsModule {}
