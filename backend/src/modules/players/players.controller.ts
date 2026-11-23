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
  Query,
  UseGuards,
} from '@nestjs/common';

import { UserRole } from '../users/enums/user.enum.js';
import { PlayersService } from './players.service.js';
import { CreatePlayerDto } from './dto/create-player.dto.js';
import { UpdatePlayerDto } from './dto/update-player.dto.js';
import { QueryPlayersDto } from './dto/query-players.dto.js';
import { ApiResponse, TApiResponse } from '../../common/api-response.js';
import {
  PlayerPaginationResponseDto,
  PlayerResponseDto,
} from './dto/player.response.dto.js';


@Controller('v1/api/players')
export class PlayersController {
  constructor(private readonly service: PlayersService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  async findAll(
    @Query() query: QueryPlayersDto,
  ): Promise<TApiResponse<PlayerPaginationResponseDto>> {
    const result = await this.service.findAll(query);
    return ApiResponse.ok(
      result,
      'Lấy danh sách cầu thủ thành công',
      HttpStatus.OK,
    );
  }

  @Get('slug/:slug')
  @HttpCode(HttpStatus.OK)
  async findBySlug(
    @Param('slug') slug: string,
  ): Promise<TApiResponse<PlayerResponseDto>> {
    const result = await this.service.findBySlug(slug);
    return ApiResponse.ok(result, 'Lấy cầu thủ thành công', HttpStatus.OK);
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  async findOne(
    @Param('id') id: string,
  ): Promise<TApiResponse<PlayerResponseDto>> {
    const result = await this.service.findOne(id);
    return ApiResponse.ok(result, 'Lấy cầu thủ thành công', HttpStatus.OK);
  }

  @Post()
  @HttpCode(HttpStatus.OK)
  async create(
    @Body() dto: CreatePlayerDto,
  ): Promise<TApiResponse<PlayerResponseDto>> {
    const result = await this.service.create(dto);
    return ApiResponse.ok(result, 'Tạo cầu thủ thành công', HttpStatus.CREATED);
  }

  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  async update(
    @Param('id') id: string,
    @Body() dto: UpdatePlayerDto,
  ): Promise<TApiResponse<PlayerResponseDto>> {
    const result = await this.service.update(id, dto);
    return ApiResponse.ok(result, 'Cập nhật cầu thủ thành công', HttpStatus.OK);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  async remove(@Param('id') id: string): Promise<TApiResponse<string>> {
    await this.service.remove(id);
    return ApiResponse.message('Xóa cầu thủ thành công', HttpStatus.OK);
  }
}
