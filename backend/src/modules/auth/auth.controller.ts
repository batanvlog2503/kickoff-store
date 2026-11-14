import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { ValidationPipe } from '../../pipes/validation.pipe.js';
import { AuthRequest } from './dto/auth.request.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body(new ValidationPipe()) authRequest: AuthRequest,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {}
}
