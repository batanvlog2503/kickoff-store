import {
  Body,
  Controller,
  Get,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { UserRole } from '../users/enums/user.enum.js';
import { OrdersService } from './orders.service.js';
import { CreateOrderDto } from './dto/create-order.dto.js';
import { QueryOrdersDto } from './dto/query-orders.dto.js';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto.js';
import { UpdatePaymentStatusDto } from './dto/update-payment-status.dto.js';
// import { ApiResponse } ... (helper của bạn)

@Controller('v1/api/orders')
@UseGuards(JwtAuthGuard)
export class OrdersController {
  constructor(private readonly service: OrdersService) {}

  // ----- khách hàng -----

  @Post('orders')
  async create(@CurrentUser('id') userId: string, @Body() dto: CreateOrderDto) {
    const result = await this.service.create(userId, dto);
    return ApiResponse.ok(result, 'Đặt hàng thành công', HttpStatus.CREATED);
  }

  @Get('orders')
  async findMine(
    @CurrentUser('id') userId: string,
    @Query() query: QueryOrdersDto,
  ) {
    const result = await this.service.findMine(userId, query);
    return ApiResponse.ok(
      result,
      'Lấy danh sách đơn hàng thành công',
      HttpStatus.OK,
    );
  }

  @Get('orders/:id')
  async findMineById(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
  ) {
    const result = await this.service.findMineById(userId, id);
    return ApiResponse.ok(result, 'Lấy đơn hàng thành công', HttpStatus.OK);
  }

  @Patch('orders/:id/cancel')
  async cancel(@CurrentUser('id') userId: string, @Param('id') id: string) {
    const result = await this.service.cancelMine(userId, id);
    return ApiResponse.ok(result, 'Hủy đơn hàng thành công', HttpStatus.OK);
  }

  // ----- admin -----

  @Get('admin/orders')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  async findAll(@Query() query: QueryOrdersDto) {
    const result = await this.service.findAll(query);
    return ApiResponse.ok(
      result,
      'Lấy danh sách đơn hàng thành công',
      HttpStatus.OK,
    );
  }

  @Get('admin/orders/:id')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  async findByIdAdmin(@Param('id') id: string) {
    const result = await this.service.findByIdAdmin(id);
    return ApiResponse.ok(result, 'Lấy đơn hàng thành công', HttpStatus.OK);
  }

  @Patch('admin/orders/:id/status')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  async updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateOrderStatusDto,
  ) {
    const result = await this.service.updateStatus(id, dto.status);
    return ApiResponse.ok(
      result,
      'Cập nhật trạng thái đơn hàng thành công',
      HttpStatus.OK,
    );
  }

  @Patch('admin/orders/:id/payment-status')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  async updatePaymentStatus(
    @Param('id') id: string,
    @Body() dto: UpdatePaymentStatusDto,
  ) {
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
}
