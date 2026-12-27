import { Process, Processor } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { MailService } from './mail.service.js';
import type { IOrderMail } from './order-mail.template.js';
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

  @Process('send-welcome-mail')
  async handleWelcomeMail(job: Job<{ email: string }>) {
    await this.mailService.sendWelcomeEmail(job.data.email);
    this.logger.log(`Đã gửi mail chào mừng (job ${job.id})`);
  }

  @Process('send-verify-mail')
  async handleVerifyMail(job: Job<{ email: string; token: string }>) {
    await this.mailService.sendVerifyEmail(job.data.email, job.data.token);
    this.logger.log(`Đã gửi mail xác nhận email (job ${job.id})`);
  }

  @Process('send-order-mail')
  async handleOrderMail(job: Job<IOrderMail>) {
    await this.mailService.sendOrderEmail(job.data);
    this.logger.log(`Đã gửi mail ${job.data.kind} của đơn ${job.data.orderCode}`);
  }

  @Process('send-login-mail')
  async handleLoginMail(
    job: Job<{ email: string; device: string; time: string }>,
  ) {
    const { email, device, time } = job.data;
    await this.mailService.sendLoginEmail(email, device, time);
    this.logger.log(`Đã gửi mail báo đăng nhập (job ${job.id})`);
  }
}
