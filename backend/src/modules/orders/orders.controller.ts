import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ClearProductCacheInterceptor } from '../../common/interceptors/clear-product-cache.interceptor.js';
import type { Request } from 'express';
import { ApiResponse, TApiResponse } from '../../common/api-response.js';
import { JwtAuthGuard } from '../../guard/jwt-auth.guard.js';
import { RolesGuard } from '../../guard/role.guard.js';
import { Roles } from '../../decorators/roles.decorators.js';
import { UserRole } from '../users/enums/user.enum.js';
import { VerifiedEmailGuard } from '../../guard/verified-email.guard.js';
import { OrdersService } from './orders.service.js';
import { readIdempotencyKey } from './idempotency-key.js';
import { CreateOrderDto } from './dto/create-order.dto.js';
import { QueryOrdersDto } from './dto/query-orders.dto.js';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto.js';
import { UpdatePaymentStatusDto } from './dto/update-payment-status.dto.js';
import {
  OrderItemResponseDto,
  OrderListResponseDto,
  OrderResponseDto,
} from './dto/order.response.dto.js';

type AuthRequest = Request & { user: { id: string } };

// Mọi route cần đăng nhập. Đơn luôn lấy theo userId trong JWT, không nhận userId từ client.
// Route tĩnh (admin) khai báo trước ':id' để không bị ':id' nuốt.
@UseGuards(JwtAuthGuard)
@UseInterceptors(ClearProductCacheInterceptor)
@Controller('v1/api/orders')
export class OrdersController {
  constructor(private readonly service: OrdersService) {}

  // ================= khách hàng =================

  // Đặt hàng từ giỏ hiện tại.
  // Header Idempotency-Key: gửi lại cùng mã thì nhận lại đơn cũ, không tạo đơn mới
  @Post()
  @UseGuards(VerifiedEmailGuard) // chưa xác nhận email thì chưa đặt được
  @HttpCode(HttpStatus.CREATED)
  async create(
    @Req() req: AuthRequest, // trong Auth sẽ có user.id
    @Body() dto: CreateOrderDto,
    @Headers('idempotency-key') keyHeader?: string,
  ): Promise<TApiResponse<OrderResponseDto>> {
    // tạo order từ giỏ
    const result = await this.service.create(
      req.user.id,
      dto,
      readIdempotencyKey(keyHeader),
    );
    return ApiResponse.ok(result, 'Đặt hàng thành công', HttpStatus.CREATED);
  }

  // Danh sách đơn của chính mình (không kèm items)
  @Get()
  @HttpCode(HttpStatus.OK)
  async findMine(
    @Req() req: AuthRequest,
    @Query() query: QueryOrdersDto,
  ): Promise<TApiResponse<OrderListResponseDto>> {
    // danh sách order của chính mình
    const result = await this.service.findMine(req.user.id, query);
    return ApiResponse.ok(
      result,
      'Lấy danh sách đơn hàng thành công',
      HttpStatus.OK,
    );
  }

  // ================= admin (đặt trước ':id') =================

  // admin tìm tất cả các đơn hàng với queryr
  @Get('admin')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  async findAll(
    @Query() query: QueryOrdersDto,
  ): Promise<TApiResponse<OrderListResponseDto>> {
    const result = await this.service.findAll(query);
    return ApiResponse.ok(
      result,
      'Lấy danh sách đơn hàng thành công',
      HttpStatus.OK,
    );
  }

  // tìm đơn hàng với orderId(id) của đơn hàng
  @Get('admin/:id')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  async findByIdAdmin(
    @Param('id') id: string,
  ): Promise<TApiResponse<OrderResponseDto>> {
    const result = await this.service.findByIdAdmin(id);
    return ApiResponse.ok(result, 'Lấy đơn hàng thành công', HttpStatus.OK);
  }

  // Các dòng sản phẩm (order_items) của một đơn bất kỳ
  // các orderItems của một orderId(id) bất kì
  @Get('admin/:id/items')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  async findItemsAdmin(
    @Param('id') id: string,
  ): Promise<TApiResponse<OrderItemResponseDto[]>> {
    const result = await this.service.findItems(id);
    return ApiResponse.ok(
      result,
      'Lấy danh sách sản phẩm của đơn thành công',
      HttpStatus.OK,
    );
  }

  // thay đổi trạng thái của một đơn bất kì thông qua orderId(id)
  @Patch('admin/:id/status')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  async updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateOrderStatusDto,
  ): Promise<TApiResponse<OrderResponseDto>> {
    const result = await this.service.updateStatus(id, dto.status);
    return ApiResponse.ok(
      result,
      'Cập nhật trạng thái đơn hàng thành công',
      HttpStatus.OK,
    );
  }

  // thay đổi trạng thái thanh toán
  @Patch('admin/:id/payment-status')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  async updatePaymentStatus(
    @Param('id') id: string,
    @Body() dto: UpdatePaymentStatusDto,
  ): Promise<TApiResponse<OrderResponseDto>> {
    const result = await this.service.updatePaymentStatus(
      id,
      dto.paymentStatus,
    );
    return ApiResponse.ok(
      result,
      'Cập nhật thanh toán thành công',
      HttpStatus.OK,
    );
  }

  // ================= khách hàng: theo :id =================

  // tìm đơn hàng theo id của đơn hàng (orderId)
  @Get(':id')
  @HttpCode(HttpStatus.OK)
  async findMineById(
    @Req() req: AuthRequest,
    @Param('id') id: string,
  ): Promise<TApiResponse<OrderResponseDto>> {
    const result = await this.service.findMineById(req.user.id, id);
    return ApiResponse.ok(result, 'Lấy đơn hàng thành công', HttpStatus.OK);
  }

  // Các dòng sản phẩm của đơn của mình
  // dòng sản phẩm đơn của mình
  @Get(':id/items')
  @HttpCode(HttpStatus.OK)
  async findMyItems(
    @Req() req: AuthRequest,
    @Param('id') id: string,
  ): Promise<TApiResponse<OrderItemResponseDto[]>> {
    const result = await this.service.findItems(id, req.user.id);
    return ApiResponse.ok(
      result,
      'Lấy danh sách sản phẩm của đơn thành công',
      HttpStatus.OK,
    );
  }
  // hủy đơn

  @Patch(':id/cancel')
  @HttpCode(HttpStatus.OK)
  async cancel(
    @Req() req: AuthRequest,
    @Param('id') id: string,
  ): Promise<TApiResponse<OrderResponseDto>> {
    const result = await this.service.cancelMine(req.user.id, id);
    return ApiResponse.ok(result, 'Hủy đơn hàng thành công', HttpStatus.OK);
  }
}
