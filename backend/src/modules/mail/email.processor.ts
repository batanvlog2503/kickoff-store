import { Process, Processor } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { MailService } from './mail.service.js';
import type { Job } from 'bull';

@Processor('emails')
export class EmailProcessor {
  private readonly logger = new Logger(EmailProcessor.name);

  constructor(private readonly mailService: MailService) {}
  @Process('send-reset-mail')
  async handleResetMail(job: Job<{ email: string; token: string }>) {
    await this.mailService.sendForgotResetEmail(job.data.email, job.data.token);
    this.logger.log(`Đã gửi mail reset (job ${job.id} ${job.data.email})`);
  }
}
