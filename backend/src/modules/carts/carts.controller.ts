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
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { CartsService } from './carts.service.js';
import { ApiResponse, TApiResponse } from '../../common/api-response.js';
import { JwtAuthGuard } from '../../guard/jwt-auth.guard.js';
import { ValidationPipe } from '../../pipes/validation.pipe.js';
import { AddCartItemDto } from './dto/add-cart-item.dto.js';
import { UpdateCartItemDto } from './dto/update-cart-item.dto.js';
import { CartResponseDto } from './dto/cart.response.dto.js';

type AuthRequest = Request & { user: { id: string } };

// Chỉ cần đăng nhập. Giỏ luôn là giỏ của user trong JWT, không nhận cartId từ client
@UseGuards(JwtAuthGuard)
@Controller('v1/api/carts')
export class CartsController {
  constructor(private readonly cartsService: CartsService) {}

  @Get('me')
  @HttpCode(HttpStatus.OK)
  async getMyCart(
    @Req() req: AuthRequest,
  ): Promise<TApiResponse<CartResponseDto>> {
    const result = await this.cartsService.getMyCart(req.user.id);
    return ApiResponse.ok(result, 'Lấy giỏ hàng thành công', HttpStatus.OK);
  }

  @Delete('me')
  @HttpCode(HttpStatus.OK)
  async clear(@Req() req: AuthRequest): Promise<TApiResponse<CartResponseDto>> {
    const result = await this.cartsService.clear(req.user.id);
    return ApiResponse.ok(result, 'Đã xóa toàn bộ giỏ hàng', HttpStatus.OK);
  }

  @Post('me/items')
  @HttpCode(HttpStatus.CREATED)
  async addItem(
    @Req() req: AuthRequest,
    @Body(new ValidationPipe()) dto: AddCartItemDto,
  ): Promise<TApiResponse<CartResponseDto>> {
    const result = await this.cartsService.addItem(req.user.id, dto);
    return ApiResponse.ok(result, 'Đã thêm vào giỏ hàng', HttpStatus.CREATED);
  }

  @Patch('me/items/:itemId')
  @HttpCode(HttpStatus.OK)
  async updateItem(
    @Req() req: AuthRequest,
    @Param('itemId') itemId: string,
    @Body(new ValidationPipe()) dto: UpdateCartItemDto,
  ): Promise<TApiResponse<CartResponseDto>> {
    const result = await this.cartsService.updateItem(req.user.id, itemId, dto);
    return ApiResponse.ok(result, 'Đã cập nhật giỏ hàng', HttpStatus.OK);
  }

  @Delete('me/items/:itemId')
  @HttpCode(HttpStatus.OK)
  async removeItem(
    @Req() req: AuthRequest,
    @Param('itemId') itemId: string,
  ): Promise<TApiResponse<CartResponseDto>> {
    const result = await this.cartsService.removeItem(req.user.id, itemId);
    return ApiResponse.ok(result, 'Đã xóa khỏi giỏ hàng', HttpStatus.OK);
  }
}


// Lý do gộp

// - cart-item không có API riêng. Mọi route của nó nằm dưới giỏ hàng của user (thêm, sửa, xóa item), và đều chạy qua getOrCreateCart(userId) rồi trả về cả giỏ bằng buildCart. Không ai gọi cart-item mà không qua cart.
// - Bảo mật gắn với giỏ. Ví dụ updateItem lọc theo { id: itemId, cartId: cart.id } để user không sửa được item của giỏ khác. Logic này cần biết cart là của ai, nên để cùng một service cho gọn.
// - Phụ thuộc hai chiều. buildCart cần đọc cart_items và gộp ảnh, còn addItem cần tạo cart trước khi thêm item. Nếu tách ra thì hai service phải gọi qua lại, dễ dẫn tới phụ thuộc vòng (circular dependency).
// - Vòng đời giống nhau. Xóa cart thì item bị xóa theo (ON DELETE CASCADE).