import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
} from '@nestjs/common';
import { UsersService } from './users.service.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { ApiResponse, TApiResponse } from '../../common/api-response.js';
import { UserResponseDto } from './dto/user.response.dto.js';
import { User } from '../../entities/user.entity.js';
import { UpdateUserDto } from './dto/update-user.dto.js';

@Controller('v1/api/users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(
    @Body() dto: CreateUserDto,
  ): Promise<TApiResponse<UserResponseDto>> {
    const result = await this.usersService.create(dto);

    return ApiResponse.ok(
      result,
      'Create User Successfully !!',
      HttpStatus.CREATED,
    );
  }

  @Get('all')
  @HttpCode(HttpStatus.OK)
  async findAllUsers(): Promise<TApiResponse<UserResponseDto[]>> {
    const result = await this.usersService.findAllUsers();

    return ApiResponse.ok(
      result,
      'find All Users Successfully !!!',
      HttpStatus.OK,
    );
  }
  @Put(':id')
  @HttpCode(HttpStatus.OK)
  async updateUser(
    @Param('id') id: string,
    dto: UpdateUserDto,
  ): Promise<TApiResponse<UserResponseDto>> {
    const result = await this.usersService.update(id, dto);

    return ApiResponse.ok(
      result,
      'Cập nhật thông tin user thành công',
      HttpStatus.OK,
    );
  }

  @Get(':id')
  async getUserById(
    @Param('id') id: string,
  ): Promise<TApiResponse<UserResponseDto>> {
    const result = await this.usersService.findById(id);

    return ApiResponse.ok(
      result,
      'Lấy thông tin user thông qua id thành công',
      HttpStatus.OK,
    );
  }
}
