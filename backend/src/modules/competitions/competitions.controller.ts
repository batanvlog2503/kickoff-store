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
import { IsEnum, IsOptional } from 'class-validator';

import { UserRole } from '../users/enums/user.enum.js';
import { CompetitionsService } from './competitions.service.js';
import { CreateCompetitionDto } from './dto/create-competition.dto.js';
import { UpdateCompetitionDto } from './dto/update-competition.dto.js';
import { CompetitionType } from './enums/competition-type.enum.js';
import { ApiResponse, TApiResponse } from '../../common/api-response.js';

import { CompetitionResponseDto } from './dto/competition.response.dto.js';

class QueryCompetitionDto {
  @IsOptional()
  @IsEnum(CompetitionType)
  type?: CompetitionType;
}
import { JwtAuthGuard } from '../../guard/jwt-auth.guard.js';
import { RolesGuard } from '../../guard/role.guard.js';
import { Roles } from '../../decorators/roles.decorators.js';

@UseInterceptors(ClearProductCacheInterceptor)
@Controller('v1/api/competitions')
export class CompetitionsController {
  constructor(private readonly service: CompetitionsService) {}

  @Get()
  async findAll(
    @Query() query: QueryCompetitionDto,
  ): Promise<TApiResponse<CompetitionResponseDto[]>> {
    const result = await this.service.findAll({
      type: query.type,

      activeOnly: true,
    });
    return ApiResponse.ok(
      result,
      'Lấy danh sách giải đấu thành công',
      HttpStatus.OK,
    );
  }

  @Get('slug/:slug')
  async findBySlug(
    @Param('slug') slug: string,
  ): Promise<TApiResponse<CompetitionResponseDto>> {
    const result = await this.service.findBySlug(slug);
    return ApiResponse.ok(result, 'Lấy giải đấu thành công', HttpStatus.OK);
  }

  @Get(':id')
  async findOne(
    @Param('id') id: string,
  ): Promise<TApiResponse<CompetitionResponseDto>> {
    const result = await this.service.findOne(id);
    return ApiResponse.ok(result, 'Lấy giải đấu thành công', HttpStatus.OK);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async create(
    @Body() dto: CreateCompetitionDto,
  ): Promise<TApiResponse<CompetitionResponseDto>> {
    const result = await this.service.create(dto);
    return ApiResponse.ok(
      result,
      'Tạo giải đấu thành công',
      HttpStatus.CREATED,
    );
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateCompetitionDto,
  ): Promise<TApiResponse<CompetitionResponseDto>> {
    const result = await this.service.update(id, dto);
    return ApiResponse.ok(
      result,
      'Cập nhật giải đấu thành công',
      HttpStatus.OK,
    );
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async remove(
    @Param('id') id: string,
  ): Promise<TApiResponse<CompetitionResponseDto | null>> {
    await this.service.remove(id);
    return ApiResponse.ok(null, 'Xóa giải đấu thành công', HttpStatus.OK);
  }
}

// không dùng spread
// async findAll(
//   filter: {
//     type?: CompetitionType;
//     teamType?: TeamType;
//     activeOnly?: boolean;
//   } = {},
// ) {
//   const where: any = {};

//   if (filter.type) {
//     where.competitionType = filter.type;
//   }

//   if (filter.teamType) {
//     where.teamType = filter.teamType;
//   }

//   if (filter.activeOnly) {
//     where.isActive = true;
//   }

//   const list = await this.repo.find({
//     where,
//     order: {
//       name: 'ASC',
//     },
//   });

//   return this.toDtos(list);
// }
