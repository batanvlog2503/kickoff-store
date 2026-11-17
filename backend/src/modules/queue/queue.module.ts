import { Module } from '@nestjs/common';
import { QueueService } from './queue.service.js';
import { QueueController } from './queue.controller.js';
import { BullModule } from '@nestjs/bull';

@Module({
  imports: [BullModule.registerQueue({ name: 'emails' })],
  controllers: [QueueController],
  providers: [QueueService],
  exports :[QueueService]
})
export class QueueModule {}
