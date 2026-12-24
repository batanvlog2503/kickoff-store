import {
  BadRequestException,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Req,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import type { Request } from 'express';
import { ApiResponse, TApiResponse } from '../../common/api-response.js';
import { JwtAuthGuard } from '../../guard/jwt-auth.guard.js';
import { MediaAssetResponseDto } from './dto/media-asset.response.dto.js';
import { MediaAssetsService } from './media-assets.service.js';
import { ProductImagesInterceptor } from '../../common/interceptors/product-images.interceptor.js';
import { RolesGuard } from '../../guard/role.guard.js';
import { Roles } from '../../decorators/roles.decorators.js';
import { UserRole } from '../users/enums/user.enum.js';

@Controller('v1/api/media-assets')
export class MediaAssetsController {
  constructor(private readonly service: MediaAssetsService) {}

  @Post('products')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(ProductImagesInterceptor)
  async uploadProductImages(
    @Req() req: Request & { user: { id: string } },
    @UploadedFiles() files: Express.Multer.File[],
  ): Promise<TApiResponse<MediaAssetResponseDto[]>> {
    if (!files?.length) {
      throw new BadRequestException('Thiếu file, field phải tên là "images"');
    }

    const result = await this.service.createMany(files, String(req.user?.id));
    return ApiResponse.ok(result, 'Tải ảnh lên thành công', HttpStatus.OK);
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async findAll(
    @Query('page', new ParseIntPipe({ optional: true })) page?: number,
    @Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
  ): Promise<TApiResponse<unknown>> {
    const result = await this.service.findAll(page, Math.min(limit ?? 20, 100));
    return ApiResponse.ok(result, 'Lấy danh sách ảnh thành công', HttpStatus.OK);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async findOne(
    @Param('id') id: string,
  ): Promise<TApiResponse<MediaAssetResponseDto>> {
    const result = await this.service.findOne(id);
    return ApiResponse.ok(result, 'Lấy ảnh thành công', HttpStatus.OK);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async remove(@Param('id') id: string): Promise<TApiResponse<string>> {
    await this.service.remove(id);
    return ApiResponse.message('Xóa ảnh thành công', HttpStatus.OK);
  }
}
