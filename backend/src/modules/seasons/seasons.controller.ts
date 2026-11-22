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
} from '@nestjs/common';

import { UserRole } from '../users/enums/user.enum.js';
import { SeasonsService } from './seasons.service.js';
import { CreateSeasonDto } from './dto/create-season.dto.js';
import { UpdateSeasonDto } from './dto/update-season.dto.js';
import { ApiResponse, TApiResponse } from '../../common/api-response.js';
import { SeasonResponseDto } from './dto/season.response.dto.js';
import { ValidationPipe } from '../../pipes/validation.pipe.js';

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
  async create(
    @Body(new ValidationPipe()) dto: CreateSeasonDto,
  ): Promise<TApiResponse<SeasonResponseDto>> {
    const result = await this.service.create(dto);

    return ApiResponse.ok(result, 'Tạo mùa mới thành công', HttpStatus.OK);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateSeasonDto) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  async remove(@Param('id') id: string): Promise<TApiResponse<string>> {
    const response = await this.service.remove(id);

    return ApiResponse.message(response, HttpStatus.OK);
  }
}
