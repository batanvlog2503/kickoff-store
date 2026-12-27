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
  UseInterceptors,
} from '@nestjs/common';
import { ClearProductCacheInterceptor } from '../../common/interceptors/clear-product-cache.interceptor.js';

import { ProductImagesService } from './product-images.service.js';
import { CreateProductImageDto } from './dto/create-product-image.dto.js';
import { UpdateProductImageDto } from './dto/update-product-image.dto.js';
import { ReorderProductImagesDto } from './dto/reorder-product-images.dto.js';
import { ApiResponse, TApiResponse } from '../../common/api-response.js';
import { ProductImageResponseDto } from './dto/product-image.response.dto.js';
import { ProductImagesByProductResponseDto } from './dto/product-images-by-product.response.dto.js';
import { ValidationPipe } from '../../pipes/validation.pipe.js';
import { JwtAuthGuard } from '../../guard/jwt-auth.guard.js';
import { RolesGuard } from '../../guard/role.guard.js';
import { Roles } from '../../decorators/roles.decorators.js';
import { UserRole } from '../users/enums/user.enum.js';

@UseInterceptors(ClearProductCacheInterceptor)
@Controller('v1/api/product-images')
export class ProductImagesController {
  constructor(private readonly service: ProductImagesService) {}

  @Get('products/:productId/images')
  async findByProduct(
    @Param('productId') productId: string,
  ): Promise<TApiResponse<ProductImagesByProductResponseDto>> {
    const result = await this.service.findByProduct(productId, true);
    return ApiResponse.ok(result, 'Lấy ảnh sản phẩm thành công', HttpStatus.OK);
  }

  @Get('admin/products/:productId/images')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async adminFindByProduct(
    @Param('productId') productId: string,
  ): Promise<TApiResponse<ProductImagesByProductResponseDto>> {
    const result = await this.service.findByProduct(productId, false);
    return ApiResponse.ok(result, 'Lấy ảnh sản phẩm thành công', HttpStatus.OK);
  }

  @Post('products/:productId/images')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  // 5-> 11
  async create(
    @Param('productId') productId: string,
    @Body(new ValidationPipe()) dto: CreateProductImageDto,
  ): Promise<TApiResponse<ProductImageResponseDto>> {
    const result = await this.service.create(productId, dto);
    return ApiResponse.ok(
      result,
      'Thêm ảnh sản phẩm thành công',
      HttpStatus.CREATED,
    );
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async update(
    @Param('id') id: string,
    @Body(new ValidationPipe()) dto: UpdateProductImageDto,
  ): Promise<TApiResponse<ProductImageResponseDto>> {
    const result = await this.service.update(id, dto);
    return ApiResponse.ok(
      result,
      'Cập nhật ảnh sản phẩm thành công',
      HttpStatus.OK,
    );
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async remove(@Param('id') id: string): Promise<TApiResponse<string>> {
    await this.service.remove(id);
    return ApiResponse.message('Xóa ảnh sản phẩm thành công', HttpStatus.OK);
  }
}
