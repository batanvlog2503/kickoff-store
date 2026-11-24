import {
  Body,
  Controller,
  Delete,
  Get,
  HttpStatus,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';

import { UserRole } from '../users/enums/user.enum.js';
import { PlayerImagesService } from './player-images.service.js';
import { CreatePlayerImageDto } from './dto/create-player-image.dto.js';
import { UpdatePlayerImageDto } from './dto/update-player-image.dto.js';
import { ApiResponse, TApiResponse } from '../../common/api-response.js';
import { PlayerImageResponseDto } from './dto/player-image.response.dto.js';
import { PlayerImagesByPlayerResponseDto } from './dto/player-image-by-player.response.dto.js';

@Controller('v1/api/player-images')
export class PlayerImagesController {
  constructor(private readonly service: PlayerImagesService) {}

  @Get('players/:playerId/images')
  async findByPlayer(
    @Param('playerId') playerId: string,
  ): Promise<TApiResponse<PlayerImagesByPlayerResponseDto>> {
    const result = await this.service.findByPlayer(playerId);
    return ApiResponse.ok(result, 'Lấy ảnh cầu thủ thành công', HttpStatus.OK);
  }

  @Post('players/:playerId/images')
  async create(
    @Param('playerId') playerId: string,
    @Body() dto: CreatePlayerImageDto,
  ): Promise<TApiResponse<PlayerImageResponseDto>> {
    const result = await this.service.create(playerId, dto);
    return ApiResponse.ok(
      result,
      'Thêm ảnh cầu thủ thành công',
      HttpStatus.CREATED,
    );
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() dto: UpdatePlayerImageDto,
  ): Promise<TApiResponse<PlayerImageResponseDto>> {
    const result = await this.service.update(id, dto);
    return ApiResponse.ok(
      result,
      'Cập nhật ảnh cầu thủ thành công',
      HttpStatus.OK,
    );
  }

  @Delete(':id')
  async remove(@Param('id') id: string): Promise<TApiResponse<string>> {
    await this.service.remove(id);
    return ApiResponse.message('Xóa ảnh cầu thủ thành công', HttpStatus.OK);
  }
}
