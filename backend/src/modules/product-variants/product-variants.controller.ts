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
import { JwtAuthGuard } from '../../guard/jwt-auth.guard.js';
import { RolesGuard } from '../../guard/role.guard.js';
import { Roles } from '../../decorators/roles.decorators.js';

@UseInterceptors(ClearProductCacheInterceptor)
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
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async findAdmin(
    @Param('productId') productId: string,
  ): Promise<TApiResponse<ProductVariantResponseDto[]>> {
    const result = await this.service.findAdminByProductVariant(productId);
    return ApiResponse.ok(result, 'Lấy biến thể thành công', HttpStatus.OK);
  }

  @Post('products/:productId/variants')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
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
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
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
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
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
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async remove(@Param('id') id: string): Promise<TApiResponse<null>> {
    await this.service.remove(id);
    return ApiResponse.ok(null, 'Xóa biến thể thành công', HttpStatus.OK);
  }
}
