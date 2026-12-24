import {
  Body,
  Controller,
  Delete,
  Get,
  HttpStatus,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { ApiResponse, TApiResponse } from '../../common/api-response.js';
import { JwtAuthGuard } from '../../guard/jwt-auth.guard.js';
import { CustomDesignsService } from './custom-designs.service.js';
import { DesignResponseDto } from './dto/design.response.dto.js';
import { SaveDesignDto } from './dto/save-design.dto.js';

type AuthRequest = Request & { user: { id: string } };

@Controller('v1/api/custom-designs')
@UseGuards(JwtAuthGuard)
export class CustomDesignsController {
  constructor(private readonly service: CustomDesignsService) {}

  @Get()
  async findMine(
    @Req() req: AuthRequest,
  ): Promise<TApiResponse<DesignResponseDto[]>> {
    const result = await this.service.findMine(req.user.id);
    return ApiResponse.ok(result, 'Lấy thiết kế thành công');
  }

  @Post()
  async create(
    @Req() req: AuthRequest,
    @Body() dto: SaveDesignDto,
  ): Promise<TApiResponse<DesignResponseDto>> {
    const result = await this.service.create(req.user.id, dto);
    return ApiResponse.ok(
      result,
      'Lưu thiết kế thành công',
      HttpStatus.CREATED,
    );
  }

  @Patch(':id')
  async update(
    @Req() req: AuthRequest,
    @Param('id') id: string,
    @Body() dto: SaveDesignDto,
  ): Promise<TApiResponse<DesignResponseDto>> {
    const result = await this.service.update(req.user.id, id, dto);
    return ApiResponse.ok(result, 'Cập nhật thiết kế thành công');
  }

  @Delete(':id')
  async remove(
    @Req() req: AuthRequest,
    @Param('id') id: string,
  ): Promise<TApiResponse<string>> {
    await this.service.remove(req.user.id, id);
    return ApiResponse.message('Xóa thiết kế thành công', HttpStatus.OK);
  }
}
