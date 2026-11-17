import { Module } from '@nestjs/common';
import { MailService } from './mail.service.js';
import { MailController } from './mail.controller.js';
import { BullModule } from '@nestjs/bull';
import { EmailProcessor } from './email.processor.js';

@Module({
  imports: [BullModule.registerQueue({ name: 'emails' })],
  controllers: [MailController],
  providers: [MailService, EmailProcessor],
  exports : [MailService]
})
export class MailModule {}
