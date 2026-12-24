import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { ApiResponse, TApiResponse } from '../../common/api-response.js';
import { JwtAuthGuard } from '../../guard/jwt-auth.guard.js';
import { RolesGuard } from '../../guard/role.guard.js';
import { Roles } from '../../decorators/roles.decorators.js';
import { UserRole } from '../users/enums/user.enum.js';
import { ReviewsService } from './reviews.service.js';
import { CreateReviewDto } from './dto/create-review.dto.js';
import { UpdateReviewStatusDto } from './dto/update-review-status.dto.js';
import {
  ProductReviewsResponseDto,
  ReviewResponseDto,
} from './dto/review.response.dto.js';

type AuthRequest = Request & { user: { id: string } };

@Controller('v1/api/reviews')
export class ReviewsController {
  constructor(private readonly service: ReviewsService) {}

  // Ai cũng xem được
  @Get('products/:productId')
  async findByProduct(
    @Param('productId') productId: string,
  ): Promise<TApiResponse<ProductReviewsResponseDto>> {
    const result = await this.service.findByProduct(productId);
    return ApiResponse.ok(result, 'Lấy đánh giá thành công');
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(JwtAuthGuard)
  async create(
    @Req() req: AuthRequest,
    @Body() dto: CreateReviewDto,
  ): Promise<TApiResponse<ReviewResponseDto>> {
    const result = await this.service.create(req.user.id, dto);
    return ApiResponse.ok(result, 'Đánh giá thành công', HttpStatus.CREATED);
  }

  @Patch(':id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateReviewStatusDto,
  ): Promise<TApiResponse<ReviewResponseDto>> {
    const result = await this.service.updateStatus(id, dto.status);
    return ApiResponse.ok(result, 'Cập nhật đánh giá thành công');
  }
}
