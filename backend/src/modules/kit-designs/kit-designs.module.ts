import { Module } from '@nestjs/common';
import { KitDesignsService } from './kit-designs.service.js';
import { KitDesignsController } from './kit-designs.controller.js';
import { KitDesign } from '../../entities/kit-design.entity.js';
import { Team } from '../../entities/team.entity.js';
import { Season } from '../../entities/season.entity.js';
import { Competition } from '../../entities/competition.entity.js';
import { TypeOrmModule } from '@nestjs/typeorm';

@Module({
  imports: [TypeOrmModule.forFeature([KitDesign, Team, Season, Competition])],
  controllers: [KitDesignsController],
  providers: [KitDesignsService],
  exports: [KitDesignsService],
})
export class KitDesignsModule {}
