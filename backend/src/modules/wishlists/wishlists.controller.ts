import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { ApiResponse, TApiResponse } from '../../common/api-response.js';
import { JwtAuthGuard } from '../../guard/jwt-auth.guard.js';
import { WishlistsService } from './wishlists.service.js';
import { QueryWishlistDto } from './dto/query-wishlist.dto.js';
import {
  WishlistResponseDto,
  WishlistStatusResponseDto,
} from './dto/wishlist.response.dto.js';

type AuthRequest = Request & { user: { id: string } };

// Chỉ cần đăng nhập. Danh sách luôn là của user trong JWT, không nhận userId từ client.
// @UseGuards(JwtAuthGuard)
@Controller('v1/api/wishlists')
export class WishlistsController {
  constructor(private readonly wishlistsService: WishlistsService) {}

  // Xem danh sách yêu thích của mình
  @Get('me')
  @HttpCode(HttpStatus.OK)
  async findMine(
    @Req() req: AuthRequest,
    @Query() query: QueryWishlistDto,
  ): Promise<TApiResponse<WishlistResponseDto>> {
    const result = await this.wishlistsService.findMine(req.user.id, query);
    return ApiResponse.ok(
      result,
      'Lấy danh sách yêu thích thành công',
      HttpStatus.OK,
    );
  }

  // Thêm sản phẩm vào yêu thích (không cần body)
  @Post('me/:productId')
  @HttpCode(HttpStatus.OK)
  async add(
    @Req() req: AuthRequest,
    @Param('productId') productId: string,
  ): Promise<TApiResponse<WishlistStatusResponseDto>> {
    const result = await this.wishlistsService.add(req.user.id, productId);
    return ApiResponse.ok(
      result,
      'Đã thêm sản phẩm vào yêu thích',
      HttpStatus.OK,
    );
  }

  // Bỏ yêu thích
  @Delete('me/:productId')
  @HttpCode(HttpStatus.OK)
  async remove(
    @Req() req: AuthRequest,
    @Param('productId') productId: string,
  ): Promise<TApiResponse<WishlistStatusResponseDto>> {
    const result = await this.wishlistsService.remove(req.user.id, productId);
    return ApiResponse.ok(
      result,
      'Đã bỏ sản phẩm khỏi yêu thích',
      HttpStatus.OK,
    );
  }
}
