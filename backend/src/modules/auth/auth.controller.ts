import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { ValidationPipe } from '../../pipes/validation.pipe.js';
import { AuthRequest } from './dto/auth.request.js';
import { ApiResponse, TApiResponse } from '../../common/api-response.js';
import { ILoginResponse } from './auth.interface.js';

import type { Request, Response } from 'express';
import { JwtAuthGuard } from '../../guard/jwt-auth.guard.js';
@Controller('v1/api/auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body(new ValidationPipe()) authRequest: AuthRequest,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<TApiResponse<ILoginResponse>> {
    const result = await this.authService.authenticate(
      authRequest,
      request,
      response,
    );

    return ApiResponse.ok(result, 'Đăng nhập thành công', HttpStatus.OK);
  }

  @Post('/refresh')
  @HttpCode(HttpStatus.OK)

  // browser đã tự gửi cookie đã lưu nên request.cookies chứa cookie
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<TApiResponse<ILoginResponse>> {
    const refreshToken = request.cookies['kickoff_refresh_token'];

    console.log('refreshToken: ', refreshToken);

    const res = await this.authService.refreshToken(request, response);
    return ApiResponse.ok(res, 'refreshToken thành công !', HttpStatus.OK);
  }

  @Post("/logout")
  @HttpCode(HttpStatus.OK)

  @UseGuards(JwtAuthGuard)

  async logout(@Req() request: Request, @Res({passthrough:true}) response:Response) :  Promise<TApiResponse<string>>{

    const result = await this.authService.logout(request, response)

    return ApiResponse.message("Đăng xuất thành công", HttpStatus.OK)


  }
  
}
