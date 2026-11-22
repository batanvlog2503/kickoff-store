import { Module } from '@nestjs/common';
import { CompetitionsService } from './competitions.service.js';
import { CompetitionsController } from './competitions.controller.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Competition } from '../../entities/competition.entity.js';
import { MediaAsset } from '../../entities/media-asset.entity.js';
import { MediaAssetsModule } from '../media-assets/media-assets.module.js';

@Module({
  imports: [TypeOrmModule.forFeature([Competition,MediaAsset]), MediaAssetsModule], 
  controllers: [CompetitionsController],
  providers: [CompetitionsService],
})
export class CompetitionsModule {}
