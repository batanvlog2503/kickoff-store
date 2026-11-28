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
import { ProductImagesService } from './product-images.service.js';
import { CreateProductImageDto } from './dto/create-product-image.dto.js';
import { UpdateProductImageDto } from './dto/update-product-image.dto.js';
import { ReorderProductImagesDto } from './dto/reorder-product-images.dto.js';
import { ApiResponse, TApiResponse } from '../../common/api-response.js';
import { ProductImageResponseDto } from './dto/product-image.response.dto.js';
import { ProductImagesByProductResponseDto } from './dto/product-images-by-product.response.dto.js';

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
  async adminFindByProduct(
    @Param('productId') productId: string,
  ): Promise<TApiResponse<ProductImagesByProductResponseDto>> {
    const result = await this.service.findByProduct(productId, false);
    return ApiResponse.ok(result, 'Lấy ảnh sản phẩm thành công', HttpStatus.OK);
  }

  @Post('products/:productId/images')
  async create(
    @Param('productId') productId: string,
    @Body() dto: CreateProductImageDto,
  ): Promise<TApiResponse<ProductImageResponseDto>> {
    const result = await this.service.create(productId, dto);
    return ApiResponse.ok(
      result,
      'Thêm ảnh sản phẩm thành công',
      HttpStatus.CREATED,
    );
  }

  @Patch('products/:productId/images/reorder')
  async reorder(
    @Param('productId') productId: string,
    @Body() dto: ReorderProductImagesDto,
  ): Promise<TApiResponse<ProductImagesByProductResponseDto>> {
    const result = await this.service.reorder(productId, dto.imageIds);
    return ApiResponse.ok(result, 'Sắp xếp ảnh thành công', HttpStatus.OK);
  }

  @Patch('product-images/:id')
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateProductImageDto,
  ): Promise<TApiResponse<ProductImageResponseDto>> {
    const result = await this.service.update(id, dto);
    return ApiResponse.ok(
      result,
      'Cập nhật ảnh sản phẩm thành công',
      HttpStatus.OK,
    );
  }

  @Delete('product-images/:id')
  async remove(@Param('id') id: string): Promise<TApiResponse<null>> {
    await this.service.remove(id);
    return ApiResponse.ok(null, 'Xóa ảnh sản phẩm thành công', HttpStatus.OK);
  }
}
