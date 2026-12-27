import { InjectQueue } from '@nestjs/bull';
import { Injectable, Logger } from '@nestjs/common';
import type { JobOptions, Queue } from 'bull';

@Injectable()
export class QueueService {
  private readonly logger = new Logger(QueueService.name);

  // tiêm vào một hàng dợi tên "emails" khớp với trong đăng ký module\
  // BullModlue.registerQueue({name:"emails"})
  constructor(@InjectQueue('emails') private readonly emailQueue: Queue) {}


  // Gửi thư. Thư được gửi ở phía sau nên khách không phải chờ,
  // máy chủ mail lỗi thì vẫn đăng nhập, đặt hàng được. Lỗi thì thử lại, tối đa 3 lần
  async sendMail<T>(
    jobName:
      | 'send-welcome-mail'
      | 'send-verify-mail'
      | 'send-login-mail'
      | 'send-order-mail',
    data: T,
  ) {
    await this.addJob(jobName, data, {
      attempts: 3,
      backoff: 10_000,
      removeOnComplete: true,
    });
  }

// hàm dùng chnung để thêm một công việc
// jobName: tên công việc. Worker dựa vào tên này để biết xử lí như thế nào
// data :  dữ liệu đi kèm job (email, token), <T> là generateDeviceId
// options là tùy chọn của Bull(attempts, backoff, delay, removeOnComplete)
  async addJob<T>(jobName: string, data: T, options: JobOptions | undefined) {
    try {
      await this.emailQueue.add(jobName, data, options);
      this.logger.log(`Đã thêm công việc ${jobName} vào hàng đợi`);
    } catch (error) {
      this.logger.error(
        `Lỗi khi thêm công việc ${jobName} vào hàng đợi ${error instanceof Error ? error.message : 'Không xác định'}`,
      );
    }
  }
}
