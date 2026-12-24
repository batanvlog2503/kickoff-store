import {
  Body,
  Controller,
  Delete,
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
import { UserAddressesService } from './user-addresses.service.js';
import { ApiResponse, TApiResponse } from '../../common/api-response.js';
import { UserAddressResponseDto } from './dto/user-address.response.dto.js';
import { CreateUserAddressDto } from './dto/create-user-address.dto.js';
import { UpdateUserAddressDto } from './dto/update-user-address.dto.js';
import { JwtAuthGuard } from '../../guard/jwt-auth.guard.js';

type AuthRequest = Request & { user: { id: string } };

// Địa chỉ luôn là của user trong JWT, không nhận userId từ client
@UseGuards(JwtAuthGuard)
@Controller('v1/api/user-addresses')
export class UserAddressesController {
  constructor(private readonly userAddressesService: UserAddressesService) {}

  @Get()
  async findMine(
    @Req() req: AuthRequest,
  ): Promise<TApiResponse<UserAddressResponseDto[]>> {
    const result = await this.userAddressesService.findMine(req.user.id);
    return ApiResponse.ok(result, 'Lấy địa chỉ thành công', HttpStatus.OK);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(
    @Req() req: AuthRequest,
    @Body() dto: CreateUserAddressDto,
  ): Promise<TApiResponse<UserAddressResponseDto>> {
    const result = await this.userAddressesService.create(req.user.id, dto);
    return ApiResponse.ok(
      result,
      'Thêm địa chỉ thành công',
      HttpStatus.CREATED,
    );
  }

  @Patch(':id')
  async update(
    @Req() req: AuthRequest,
    @Param('id') id: string,
    @Body() dto: UpdateUserAddressDto,
  ): Promise<TApiResponse<UserAddressResponseDto>> {
    const result = await this.userAddressesService.update(req.user.id, id, dto);
    return ApiResponse.ok(result, 'Cập nhật địa chỉ thành công', HttpStatus.OK);
  }

  @Delete(':id')
  async remove(
    @Req() req: AuthRequest,
    @Param('id') id: string,
  ): Promise<TApiResponse<string>> {
    await this.userAddressesService.remove(req.user.id, id);
    return ApiResponse.message('Xóa địa chỉ thành công', HttpStatus.OK);
  }
}
