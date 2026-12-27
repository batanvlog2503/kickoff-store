import {
  Body,
  Controller,
  Delete,
  Get,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ClearProductCacheInterceptor } from '../../common/interceptors/clear-product-cache.interceptor.js';

import { UserRole } from '../users/enums/user.enum.js';
import { ProductsService } from './products.service.js';
import { CreateProductDto } from './dto/create-product.dto.js';
import { UpdateProductDto } from './dto/update-product.dto.js';
import { QueryProductsDto } from './dto/query-products.dto.js';
import { ApiResponse, TApiResponse } from '../../common/api-response.js';
import {
  ProductPaginationResponseDto,
  ProductResponseDto,
} from './dto/product.response.dto.js';
// import { ApiResponse } ... (helper của bạn)
import { JwtAuthGuard } from '../../guard/jwt-auth.guard.js';
import { RolesGuard } from '../../guard/role.guard.js';
import { Roles } from '../../decorators/roles.decorators.js';

@UseInterceptors(ClearProductCacheInterceptor)
@Controller('v1/api/products')
export class ProductsController {
  constructor(private readonly service: ProductsService) {}

  // ===== Công khai: chỉ ACTIVE =====
  @Get('')
  async findAll(
    @Query() query: QueryProductsDto,
  ): Promise<TApiResponse<ProductPaginationResponseDto>> {
    const result = await this.service.findForShop(query);
    return ApiResponse.ok(
      result,
      'Lấy danh sách sản phẩm thành công',
      HttpStatus.OK,
    );
  }

  @Get('slug/:slug')
  async findBySlug(
    @Param('slug') slug: string,
  ): Promise<TApiResponse<ProductResponseDto>> {
    const result = await this.service.findBySlug(slug);
    return ApiResponse.ok(result, 'Lấy sản phẩm thành công', HttpStatus.OK);
  }

  // ===== Admin: mọi trạng thái =====
  // Route tĩnh ('admin', 'admin/:id') phải khai báo TRƯỚC ':id',
  // nếu không ':id' sẽ bắt luôn chữ "admin" làm id.
  @Get('admin')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async adminFindAll(
    @Query() query: QueryProductsDto,
  ): Promise<TApiResponse<ProductPaginationResponseDto>> {
    const result = await this.service.findAll(query, false);
    return ApiResponse.ok(
      result,
      'Lấy danh sách sản phẩm thành công',
      HttpStatus.OK,
    );
  }

  @Get('admin/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async adminFindOne(
    @Param('id') id: string,
  ): Promise<TApiResponse<ProductResponseDto>> {
    const result = await this.service.findOne(id, false);
    return ApiResponse.ok(result, 'Lấy sản phẩm thành công', HttpStatus.OK);
  }

  // Công khai theo id: để SAU các route 'admin' ở trên
  @Get(':id')
  async findOne(
    @Param('id') id: string,
  ): Promise<TApiResponse<ProductResponseDto>> {
    const result = await this.service.findOne(id, true);
    return ApiResponse.ok(result, 'Lấy sản phẩm thành công', HttpStatus.OK);
  }

  @Post('')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async create(
    @Body() dto: CreateProductDto,
  ): Promise<TApiResponse<ProductResponseDto>> {
    const result = await this.service.create(dto);
    return ApiResponse.ok(
      result,
      'Tạo sản phẩm thành công',
      HttpStatus.CREATED,
    );
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateProductDto,
  ): Promise<TApiResponse<ProductResponseDto>> {
    const result = await this.service.update(id, dto);
    return ApiResponse.ok(
      result,
      'Cập nhật sản phẩm thành công',
      HttpStatus.OK,
    );
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async remove(@Param('id') id: string): Promise<TApiResponse<string>> {
    await this.service.remove(id);
    return ApiResponse.message('Xóa sản phẩm thành công', HttpStatus.OK);
  }
}
