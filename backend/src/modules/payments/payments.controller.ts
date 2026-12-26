import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { ApiResponse, TApiResponse } from '../../common/api-response.js';
import { JwtAuthGuard } from '../../guard/jwt-auth.guard.js';
import { RolesGuard } from '../../guard/role.guard.js';
import { SepayGuard } from '../../guard/sepay.guard.js';
import { Roles } from '../../decorators/roles.decorators.js';
import { UserRole } from '../users/enums/user.enum.js';
import { PaymentsService } from './payments.service.js';
import { SepaySyncService } from './sepay-sync.service.js';
import { SepayWebhookDto } from './dto/sepay-webhook.dto.js';
import {
  PaymentResponseDto,
  PaymentTransactionResponseDto,
} from './dto/payment.response.dto.js';

type AuthRequest = Request & { user: { id: string } };

@Controller('v1/api/payments')
export class PaymentsController {
  constructor(
    private readonly service: PaymentsService,
    private readonly sepaySync: SepaySyncService,
  ) {}

  // Lấy mã QR và số tài khoản để chuyển khoản cho một đơn của mình
  @Post('orders/:orderId')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  async getOrCreate(
    @Req() req: AuthRequest,
    @Param('orderId') orderId: string,
  ): Promise<TApiResponse<PaymentResponseDto>> {
    const result = await this.service.getOrCreate(req.user.id, orderId);
    this.sepaySync.checkSoon(); // trang này gọi lại 5 giây một lần khi chờ tiền
    return ApiResponse.ok(result, 'Lấy thông tin chuyển khoản thành công');
  }

  // SePay gọi vào đây. SePay yêu cầu đúng dạng { success: true }
  // nên route này không dùng ApiResponse
  @Post('webhooks/sepay')
  @HttpCode(HttpStatus.OK)
  @UseGuards(SepayGuard)
  async sepayWebhook(@Body() dto: SepayWebhookDto) {
    await this.service.handleWebhook(dto);
    return { success: true };
  }

  @Get('admin/transactions')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async findTransactions(): Promise<
    TApiResponse<PaymentTransactionResponseDto[]>
  > {
    const result = await this.service.findTransactions();
    return ApiResponse.ok(result, 'Lấy giao dịch thành công');
  }
}
