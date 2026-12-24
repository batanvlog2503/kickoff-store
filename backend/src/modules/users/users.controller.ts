import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { UsersService } from './users.service.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { ApiResponse, TApiResponse } from '../../common/api-response.js';
import { UserResponseDto } from './dto/user.response.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { JwtAuthGuard } from '../../guard/jwt-auth.guard.js';
import { RolesGuard } from '../../guard/role.guard.js';
import { Roles } from '../../decorators/roles.decorators.js';
import { UserRole } from './enums/user.enum.js';

type AuthRequest = Request & { user: { id: string } };

@Controller('v1/api/users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // Đăng ký: ai cũng gọi được
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(
    @Body() dto: CreateUserDto,
  ): Promise<TApiResponse<UserResponseDto>> {
    const result = await this.usersService.create(dto);
    return ApiResponse.ok(result, 'Đăng ký thành công', HttpStatus.CREATED);
  }

  // ===== Hồ sơ của chính mình =====
  // Route tĩnh 'me' phải nằm TRƯỚC ':id'
  @Get('me')
  @UseGuards(JwtAuthGuard)
  async getMe(@Req() req: AuthRequest): Promise<TApiResponse<UserResponseDto>> {
    const result = await this.usersService.findById(req.user.id);
    return ApiResponse.ok(result, 'Lấy hồ sơ thành công', HttpStatus.OK);
  }

  @Patch('me')
  @UseGuards(JwtAuthGuard)
  async updateMe(
    @Req() req: AuthRequest,
    @Body() dto: UpdateUserDto,
  ): Promise<TApiResponse<UserResponseDto>> {
    const result = await this.usersService.update(req.user.id, dto);
    return ApiResponse.ok(result, 'Cập nhật hồ sơ thành công', HttpStatus.OK);
  }

  // ===== Admin =====
  @Get('all')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async findAllUsers(): Promise<TApiResponse<UserResponseDto[]>> {
    const result = await this.usersService.findAllUsers();
    return ApiResponse.ok(
      result,
      'Lấy danh sách người dùng thành công',
      HttpStatus.OK,
    );
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async updateUser(
    @Param('id') id: string,
    @Body() dto: UpdateUserDto,
  ): Promise<TApiResponse<UserResponseDto>> {
    const result = await this.usersService.update(id, dto);
    return ApiResponse.ok(
      result,
      'Cập nhật thông tin user thành công',
      HttpStatus.OK,
    );
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async getUserById(
    @Param('id') id: string,
  ): Promise<TApiResponse<UserResponseDto>> {
    const result = await this.usersService.findById(id);
    return ApiResponse.ok(
      result,
      'Lấy thông tin user thành công',
      HttpStatus.OK,
    );
  }
}
