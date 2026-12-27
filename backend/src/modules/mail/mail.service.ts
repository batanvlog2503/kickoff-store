import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import * as nodemailer from 'nodemailer';
import { buildOrderMail, type IOrderMail } from './order-mail.template.js';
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

  // Gửi khi vừa đăng ký bằng mật khẩu, hoặc khi khách bấm gửi lại
  async sendVerifyEmail(to: string, token: string): Promise<void> {
    const link = `${this.configService.get('FRONTEND_URL')}/verify-email?token=${token}`;
    await this.transporter.sendMail({
      from: this.configService.get<string>('MAIL_FROM'),
      to,
      subject: 'Xác nhận email của bạn tại KickOff Store',
      html: `<p>Chào mừng bạn đến với KickOff Store.</p>
             <p>Bấm vào liên kết để xác nhận email (hiệu lực 24 giờ), sau đó bạn có thể đặt hàng:</p>
             <p><a href="${link}">${link}</a></p>
             <p>Nếu bạn không đăng ký, đừng bấm và hãy bỏ qua email này.</p>`,
    });
  }

  // Đặt hàng, đã nhận tiền, hủy đơn
  async sendOrderEmail(order: IOrderMail): Promise<void> {
    const frontendUrl = this.configService.get<string>('FRONTEND_URL') ?? '';
    await this.transporter.sendMail({
      from: this.configService.get<string>('MAIL_FROM'),
      to: order.email,
      ...buildOrderMail(order, frontendUrl),
    });
  }

  // Gửi khi vừa tạo tài khoản bằng Google
  async sendWelcomeEmail(to: string): Promise<void> {
    const shopLink = `${this.configService.get('FRONTEND_URL')}/shop`;
    await this.transporter.sendMail({
      from: this.configService.get<string>('MAIL_FROM'),
      to,
      subject: 'Chào mừng bạn đến với KickOff Store',
      html: `<p>Tài khoản KickOff Store của bạn đã được tạo với email này.</p>
             <p><a href="${shopLink}">Xem áo đấu</a></p>
             <p>Nếu bạn không đăng ký, hãy trả lời email này để chúng tôi kiểm tra.</p>`,
    });
  }

  // Gửi mỗi lần đăng nhập, để chủ tài khoản biết nếu có người lạ vào
  async sendLoginEmail(to: string, device: string, time: string): Promise<void> {
    const resetLink = `${this.configService.get('FRONTEND_URL')}/forgot-password`;
    await this.transporter.sendMail({
      from: this.configService.get<string>('MAIL_FROM'),
      to,
      subject: 'Tài khoản KickOff Store vừa được đăng nhập',
      html: `<p>Tài khoản của bạn vừa được đăng nhập.</p>
             <p>Thời gian: ${time}<br>Thiết bị: ${device}</p>
             <p>Nếu là bạn, không cần làm gì thêm.</p>
             <p>Nếu không phải bạn, hãy <a href="${resetLink}">đổi mật khẩu ngay</a>.
             Đổi xong, mọi thiết bị đang đăng nhập sẽ bị đăng xuất.</p>`,
    });
  }
}
