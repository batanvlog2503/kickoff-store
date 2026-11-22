import { Module } from '@nestjs/common';
import { SeasonsService } from './seasons.service.js';
import { SeasonsController } from './seasons.controller.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Season } from '../../entities/season.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([Season])],
  controllers: [SeasonsController],
  providers: [SeasonsService],
})
export class SeasonsModule {}
