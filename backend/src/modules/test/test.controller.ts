import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../guard/jwt-auth.guard.js';

@Controller('v1/api/test')
export class TestController {
  @Get()
  @UseGuards(JwtAuthGuard)
  test() {
    return 'Xin chào nest js';
  }
}
