import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
} from '@nestjs/common';
import { UsersService } from './users.service.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { ApiResponse, TApiResponse } from '../../common/api-response.js';
import { UserResponseDto } from './dto/user.response.dto.js';
import { User } from '../../entities/user.entity.js';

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
}
