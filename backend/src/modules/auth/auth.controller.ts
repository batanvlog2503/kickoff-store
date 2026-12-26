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
import { LoginThrottlerGuard } from '../../guard/login-throttler.guard.js';
import { JwtAuthGuard } from '../../guard/jwt-auth.guard.js';
import { PasswordResetService } from './password-reset.service.js';
import { ForgotPasswordRequest } from './dto/forgot-password.request.js';
import { GoogleLoginRequest } from './dto/google-login.request.js';
import { ResetPasswordRequest } from './dto/reset-password.request.js';
@Controller('v1/api/auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly passwordResetService: PasswordResetService,
  ) {}

  @Post('login')
  @UseGuards(LoginThrottlerGuard)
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

  // Trình duyệt gửi mã đăng nhập mà Google vừa cấp
  @Post('google')
  @UseGuards(LoginThrottlerGuard)
  @HttpCode(HttpStatus.OK)
  async loginWithGoogle(
    @Body(new ValidationPipe()) dto: GoogleLoginRequest,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<TApiResponse<ILoginResponse>> {
    const result = await this.authService.authenticateWithGoogle(
      dto.credential,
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
    const res = await this.authService.refreshToken(request, response);
    return ApiResponse.ok(res, 'refreshToken thành công !', HttpStatus.OK);
  }

  @Post('/logout')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<TApiResponse<string>> {
    const result = await this.authService.logout(request, response);

    return ApiResponse.message('Đăng xuất thành công', HttpStatus.OK);
  }

  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  async forgotPassword(
    @Body(new ValidationPipe()) dto: ForgotPasswordRequest,
    @Req() request: Request,
  ): Promise<TApiResponse<string>> {
    await this.passwordResetService.forgotPassword(dto, request);

    return ApiResponse.message(
      'Nếu email có tài khoản, link đặt lại mật khẩu đã được gửi',
      HttpStatus.OK,
    );
  }

  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  async resetPassword(
    @Body(new ValidationPipe()) dto: ResetPasswordRequest,
  ): Promise<TApiResponse<string>> {
    const result = await this.passwordResetService.resetPassword(dto);

    return ApiResponse.message('Đổi mật khẩu thành công', HttpStatus.OK);
  }
}
