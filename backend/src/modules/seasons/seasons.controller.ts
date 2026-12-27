import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ClearProductCacheInterceptor } from '../../common/interceptors/clear-product-cache.interceptor.js';

import { UserRole } from '../users/enums/user.enum.js';
import { SeasonsService } from './seasons.service.js';
import { CreateSeasonDto } from './dto/create-season.dto.js';
import { UpdateSeasonDto } from './dto/update-season.dto.js';
import { ApiResponse, TApiResponse } from '../../common/api-response.js';
import { SeasonResponseDto } from './dto/season.response.dto.js';
import { ValidationPipe } from '../../pipes/validation.pipe.js';
import { JwtAuthGuard } from '../../guard/jwt-auth.guard.js';
import { RolesGuard } from '../../guard/role.guard.js';
import { Roles } from '../../decorators/roles.decorators.js';

@UseInterceptors(ClearProductCacheInterceptor)
@Controller('v1/api/seasons')
export class SeasonsController {
  constructor(private readonly service: SeasonsService) {}

  // Công khai
  @Get()
  @HttpCode(HttpStatus.OK)
  async findAll(): Promise<TApiResponse<SeasonResponseDto[]>> {
    const result = await this.service.findAll();

    return ApiResponse.ok(
      result,
      'Lấy danh sách mùa thành công',
      HttpStatus.OK,
    );
  }

  @Get(':id')
  async findOne(
    @Param('id') id: string,
  ): Promise<TApiResponse<SeasonResponseDto>> {
    const result = await this.service.findById(id);

    return ApiResponse.ok(result, 'Lấy mùa thành công', HttpStatus.OK);
  }

  // Chỉ ADMIN
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async create(
    @Body(new ValidationPipe()) dto: CreateSeasonDto,
  ): Promise<TApiResponse<SeasonResponseDto>> {
    const result = await this.service.create(dto);

    return ApiResponse.ok(result, 'Tạo mùa mới thành công', HttpStatus.OK);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  update(@Param('id') id: string, @Body() dto: UpdateSeasonDto) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async remove(@Param('id') id: string): Promise<TApiResponse<string>> {
    const response = await this.service.remove(id);

    return ApiResponse.message(response, HttpStatus.OK);
  }
}
