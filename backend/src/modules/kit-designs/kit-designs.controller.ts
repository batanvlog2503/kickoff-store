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

import { KitDesignsService } from './kit-designs.service.js';
import { CreateKitDesignDto } from './dto/create-kit-design.dto.js';
import { UpdateKitDesignDto } from './dto/update-kit-design.dto.js';
import { QueryKitDesignsDto } from './dto/query-kit-designs.dto.js';
import { ApiResponse, TApiResponse } from '../../common/api-response.js';
import {
  KitDesignPaginationResponseDto,
  KitDesignResponseDto,
} from './dto/kit-design.response.dto.js';
import { JwtAuthGuard } from '../../guard/jwt-auth.guard.js';
import { RolesGuard } from '../../guard/role.guard.js';
import { Roles } from '../../decorators/roles.decorators.js';
import { UserRole } from '../users/enums/user.enum.js';

@UseInterceptors(ClearProductCacheInterceptor)
@Controller('v1/api/kit-designs')
export class KitDesignsController {
  constructor(private readonly service: KitDesignsService) {}

  // ===== Công khai: chỉ mẫu đã xuất bản =====
  @Get('')
  async findAll(
    @Query() query: QueryKitDesignsDto,
  ): Promise<TApiResponse<KitDesignPaginationResponseDto>> {
    const result = await this.service.findAll(query, true);
    return ApiResponse.ok(
      result,
      'Lấy danh sách mẫu áo thành công',
      HttpStatus.OK,
    );
  }

  @Get('slug/:slug')
  async findBySlug(
    @Param('slug') slug: string,
  ): Promise<TApiResponse<KitDesignResponseDto>> {
    const result = await this.service.findBySlug(slug);
    return ApiResponse.ok(result, 'Lấy mẫu áo thành công', HttpStatus.OK);
  }

  // ===== Admin: thấy cả bản nháp =====
  // Route tĩnh ('admin', 'admin/:id') phải khai báo TRƯỚC ':id',
  // nếu không ':id' sẽ bắt luôn chữ "admin" làm id.
  @Get('admin')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async adminFindAll(
    @Query() query: QueryKitDesignsDto,
  ): Promise<TApiResponse<KitDesignPaginationResponseDto>> {
    const result = await this.service.findAll(query, false);
    return ApiResponse.ok(
      result,
      'Lấy danh sách mẫu áo thành công',
      HttpStatus.OK,
    );
  }

  @Get('admin/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async adminFindOne(
    @Param('id') id: string,
  ): Promise<TApiResponse<KitDesignResponseDto>> {
    const result = await this.service.findOne(id, false);
    return ApiResponse.ok(result, 'Lấy mẫu áo thành công', HttpStatus.OK);
  }

  // Công khai theo id: để SAU các route 'admin' ở trên
  @Get(':id')
  async findOne(
    @Param('id') id: string,
  ): Promise<TApiResponse<KitDesignResponseDto>> {
    const result = await this.service.findOne(id, true);
    return ApiResponse.ok(result, 'Lấy mẫu áo thành công', HttpStatus.OK);
  }

  @Post('')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async create(
    @Body() dto: CreateKitDesignDto,
  ): Promise<TApiResponse<KitDesignResponseDto>> {
    const result = await this.service.create(dto);
    return ApiResponse.ok(result, 'Tạo mẫu áo thành công', HttpStatus.CREATED);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateKitDesignDto,
  ): Promise<TApiResponse<KitDesignResponseDto>> {
    const result = await this.service.update(id, dto);
    return ApiResponse.ok(result, 'Cập nhật mẫu áo thành công', HttpStatus.OK);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async remove(@Param('id') id: string): Promise<TApiResponse<string>> {
    await this.service.remove(id);
    return ApiResponse.message('Xóa mẫu áo thành công', HttpStatus.OK);
  }
}
