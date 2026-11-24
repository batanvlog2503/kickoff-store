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
import { KitPlayersService } from './kit-players.service.js';
import { CreateKitPlayerDto } from './dto/create-kit-player.dto.js';
import { UpdateKitPlayerDto } from './dto/update-kit-player.dto.js';
import { ApiResponse, TApiResponse } from '../../common/api-response.js';
import {
  KitPlayerResponseDto,
  KitPlayersByKitResponseDto,
} from './dto/kit-player.response.dto.js';
// import { ApiResponse } ... (helper của bạn)

@Controller('v1/api/kit-players')
export class KitPlayersController {
  constructor(private readonly service: KitPlayersService) {}

  @Get('kit-designs/:kitDesignId/players')
  // trả về mẫu áo cùng với danh sách các cầu thủ sử dụng mẫu áo đó
  async findByKit(
    @Param('kitDesignId') kitDesignId: string,
  ): Promise<TApiResponse<KitPlayersByKitResponseDto>> {
    const result = await this.service.findByKit(kitDesignId, true);
    return ApiResponse.ok(
      result,
      'Lấy cầu thủ của mẫu áo thành công',
      HttpStatus.OK,
    );
  }

  @Get('admin/kit-designs/:kitDesignId/players')
  async adminFindByKit(
    @Param('kitDesignId') kitDesignId: string,
  ): Promise<TApiResponse<KitPlayersByKitResponseDto>> {
    const result = await this.service.findByKit(kitDesignId, false);
    return ApiResponse.ok(
      result,
      'Lấy cầu thủ của mẫu áo thành công',
      HttpStatus.OK,
    );
  }

  @Post('kit-designs/:kitDesignId/players')
  async create(
    @Param('kitDesignId') kitDesignId: string,
    @Body() dto: CreateKitPlayerDto,
  ): Promise<TApiResponse<KitPlayerResponseDto>> {
    const result = await this.service.create(kitDesignId, dto);
    return ApiResponse.ok(
      result,
      'Gắn cầu thủ vào mẫu áo thành công',
      HttpStatus.CREATED,
    );
  }

  @Patch('kit-designs/:kitDesignId/players/:playerId')
  async update(
    @Param('kitDesignId') kitDesignId: string,
    @Param('playerId') playerId: string,
    @Body() dto: UpdateKitPlayerDto,
  ): Promise<TApiResponse<KitPlayerResponseDto>> {
    const result = await this.service.update(kitDesignId, playerId, dto);
    return ApiResponse.ok(result, 'Cập nhật thành công', HttpStatus.OK);
  }

  @Delete('kit-designs/:kitDesignId/players/:playerId')
  async remove(
    @Param('kitDesignId') kitDesignId: string,
    @Param('playerId') playerId: string,
  ): Promise<TApiResponse<string>> {
    await this.service.remove(kitDesignId, playerId);
    return ApiResponse.message(
      'Gỡ cầu thủ khỏi mẫu áo thành công',
      HttpStatus.OK,
    );
  }
}
