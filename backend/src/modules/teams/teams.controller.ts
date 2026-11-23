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
} from '@nestjs/common';

import { UserRole } from '../users/enums/user.enum.js';
import { TeamsService } from './teams.service.js';
import { CreateTeamDto } from './dto/create-team.dto.js';
import { UpdateTeamDto } from './dto/update-team.dto.js';
import { QueryTeamsDto } from './dto/query-teams.dto.js';
import { ApiResponse, TApiResponse } from '../../common/api-response.js';
import {
  TeamPaginationResponseDto,
  TeamResponseDto,
} from './dto/team.response.dto.js';
// import { ApiResponse } ... (helper của bạn)

@Controller('v1/api/teams')
export class TeamsController {
  constructor(private readonly service: TeamsService) {}

  @Get()
  async findAll(
    @Query() query: QueryTeamsDto,
  ): Promise<TApiResponse<TeamPaginationResponseDto>> {
    const result = await this.service.findAll(query, true);
    return ApiResponse.ok(
      result,
      'Lấy danh sách đội bóng thành công',
      HttpStatus.OK,
    );
  }

  @Get('slug/:slug')
  async findBySlug(
    @Param('slug') slug: string,
  ): Promise<TApiResponse<TeamResponseDto>> {
    const result = await this.service.findBySlug(slug);
    return ApiResponse.ok(result, 'Lấy đội bóng thành công', HttpStatus.OK);
  }

  @Get(':id')
  async findOne(
    @Param('id') id: string,
  ): Promise<TApiResponse<TeamResponseDto>> {
    const result = await this.service.findOne(id);
    return ApiResponse.ok(result, 'Lấy đội bóng thành công', HttpStatus.OK);
  }

  @Post()
  async create(
    @Body() dto: CreateTeamDto,
  ): Promise<TApiResponse<TeamResponseDto>> {
    const result = await this.service.create(dto);
    return ApiResponse.ok(
      result,
      'Tạo đội bóng thành công',
      HttpStatus.CREATED,
    );
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateTeamDto,
  ): Promise<TApiResponse<TeamResponseDto>> {
    const result = await this.service.update(id, dto);
    return ApiResponse.ok(
      result,
      'Cập nhật đội bóng thành công',
      HttpStatus.OK,
    );
  }

  @Delete(':id')
  async remove(@Param('id') id: string): Promise<TApiResponse<string>> {
    await this.service.remove(id);
    return ApiResponse.message('Xóa đội bóng thành công', HttpStatus.OK);
  }
}
