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
import { ProductVariantsService } from './product-variants.service.js';
import { CreateProductVariantDto } from './dto/create-product-variant.dto.js';
import { UpdateProductVariantDto } from './dto/update-product-variant.dto.js';
import { AdjustStockDto } from './dto/adjust-stock.dto.js';
import { ApiResponse, TApiResponse } from '../../common/api-response.js';
import {
  ProductVariantResponseDto,
  PublicVariantResponseDto,
} from './dto/product-variant.response.dto.js';

@Controller('v1/api/product-variants')
export class ProductVariantsController {
  constructor(private readonly service: ProductVariantsService) {}

  @Get('products/:productId/variants')
  async findPublic(
    @Param('productId') productId: string,
  ): Promise<TApiResponse<PublicVariantResponseDto[]>> {
    const result = await this.service.findPublicByProductVariant(productId);
    return ApiResponse.ok(result, 'Lấy biến thể thành công', HttpStatus.OK);
  }

  @Get('admin/products/:productId/variants')
  async findAdmin(
    @Param('productId') productId: string,
  ): Promise<TApiResponse<ProductVariantResponseDto[]>> {
    const result = await this.service.findAdminByProductVariant(productId);
    return ApiResponse.ok(result, 'Lấy biến thể thành công', HttpStatus.OK);
  }

  @Post('products/:productId/variants')
  async create(
    @Param('productId') productId: string,
    @Body() dto: CreateProductVariantDto,
  ): Promise<TApiResponse<ProductVariantResponseDto>> {
    const result = await this.service.create(productId, dto);
    return ApiResponse.ok(
      result,
      'Tạo biến thể thành công',
      HttpStatus.CREATED,
    );
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateProductVariantDto,
  ): Promise<TApiResponse<ProductVariantResponseDto>> {
    const result = await this.service.update(id, dto);
    return ApiResponse.ok(
      result,
      'Cập nhật biến thể thành công',
      HttpStatus.OK,
    );
  }

  @Patch(':id/stock')
  async adjustStock(
    @Param('id') id: string,
    @Body() dto: AdjustStockDto,
  ): Promise<TApiResponse<ProductVariantResponseDto>> {
    const result = await this.service.adjustStock(id, dto);
    return ApiResponse.ok(
      result,
      'Điều chỉnh tồn kho thành công',
      HttpStatus.OK,
    );
  }

  @Delete(':id')
  async remove(@Param('id') id: string): Promise<TApiResponse<null>> {
    await this.service.remove(id);
    return ApiResponse.ok(null, 'Xóa biến thể thành công', HttpStatus.OK);
  }
}
