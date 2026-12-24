import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CustomDesign } from '../../entities/custom-design.entity.js';
import { CustomDesignsController } from './custom-designs.controller.js';
import { CustomDesignsService } from './custom-designs.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([CustomDesign])],
  controllers: [CustomDesignsController],
  providers: [CustomDesignsService],
})
export class CustomDesignsModule {}
