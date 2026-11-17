import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import * as nodemailer from 'nodemailer';
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: nodemailer.Transporter;
  constructor(private readonly configService: ConfigService) {
    this.transporter = nodemailer.createTransport({
      host: this.configService.get<string>('MAIL_HOST'),
      port: Number(this.configService.getOrThrow<string>('MAIL_PORT')),
      secure: false,
      auth: {
        user: this.configService.get<string>('MAIL_USER'),
        pass: this.configService.get<string>('MAIL_PASS'),
      },
    });
  }
  async sendForgotResetEmail(to: string, token: string): Promise<void> {
    const link = `${this.configService.get('FRONTEND_URL')}/reset-password?token=${token}`;
    await this.transporter.sendMail({
      from: this.configService.get<string>('MAIL_FROM'),
      to,
      subject: 'Đặt lại mật khẩu KickOff Store',
      html: `<p>Bấm vào liên kết để đặt lại mật khẩu (hiệu lực 1 giờ):</p>
             <p><a href="${link}">${link}</a></p>
             <p>Nếu bạn không yêu cầu, hãy bỏ qua email này.</p>`,
    });
  }
}
