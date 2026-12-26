import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { ApiResponse, TApiResponse } from '../../common/api-response.js';
import { Roles } from '../../decorators/roles.decorators.js';
import { JwtAuthGuard } from '../../guard/jwt-auth.guard.js';
import { RolesGuard } from '../../guard/role.guard.js';
import { UserRole } from '../users/enums/user.enum.js';
import { CouponsService } from './coupons.service.js';
import { CheckCouponDto } from './dto/check-coupon.dto.js';
import {
  AvailableCouponResponseDto,
  CheckCouponResponseDto,
  CouponResponseDto,
} from './dto/coupon.response.dto.js';
import { CreateCouponDto } from './dto/create-coupon.dto.js';
import { UpdateCouponDto } from './dto/update-coupon.dto.js';

type AuthRequest = Request & { user: { id: string } };

@Controller('v1/api/coupons')
@UseGuards(JwtAuthGuard, RolesGuard)
export class CouponsController {
  constructor(private readonly service: CouponsService) {}

  // Các mã khách này đang dùng được
  @Get('available')
  async findAvailable(
    @Req() req: AuthRequest,
  ): Promise<TApiResponse<AvailableCouponResponseDto[]>> {
    const result = await this.service.findAvailable(req.user.id);
    return ApiResponse.ok(result, 'Lấy mã đang có thành công');
  }

  // Khách nhập mã ở trang thanh toán
  @Post('check')
  @HttpCode(HttpStatus.OK)
  async check(
    @Req() req: AuthRequest,
    @Body() dto: CheckCouponDto,
  ): Promise<TApiResponse<CheckCouponResponseDto>> {
    const result = await this.service.check(req.user.id, dto);
    return ApiResponse.ok(result, 'Áp dụng mã thành công');
  }

  @Get()
  @Roles(UserRole.ADMIN)
  async findAll(): Promise<TApiResponse<CouponResponseDto[]>> {
    const result = await this.service.findAll();
    return ApiResponse.ok(result, 'Lấy mã giảm giá thành công');
  }

  @Post()
  @Roles(UserRole.ADMIN)
  async create(
    @Body() dto: CreateCouponDto,
  ): Promise<TApiResponse<CouponResponseDto>> {
    const result = await this.service.create(dto);
    return ApiResponse.ok(result, 'Tạo mã thành công', HttpStatus.CREATED);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN)
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateCouponDto,
  ): Promise<TApiResponse<CouponResponseDto>> {
    const result = await this.service.setActive(id, dto.isActive);
    return ApiResponse.ok(result, 'Cập nhật mã thành công');
  }
}
