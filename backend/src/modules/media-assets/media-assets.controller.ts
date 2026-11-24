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
import { JwtAuthGuard } from '../../guard/jwt-auth.guard.js';
import { MediaAssetsService } from './media-assets.service.js';
import { ProductImagesInterceptor } from '../../common/interceptors/product-images.interceptor.js';

@Controller('v1/api/media-assets')
export class MediaAssetsController {
  constructor(private readonly service: MediaAssetsService) {}

  @Post('products')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(ProductImagesInterceptor)
  uploadProductImages(
    @Req() req: Request & { user: { id: string } },
    @UploadedFiles() files: Express.Multer.File[],
  ) {
    if (!files?.length) {
      throw new BadRequestException('Thiếu file, field phải tên là "images"');
    }

    return this.service.createMany(files, String(req.user?.id));
  }

  @Get()
  findAll(
    @Query('page', new ParseIntPipe({ optional: true })) page?: number,
    @Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
  ) {
    return this.service.findAll(page, Math.min(limit ?? 20, 100));
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}
