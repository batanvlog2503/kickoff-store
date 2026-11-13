import { Controller, Get } from '@nestjs/common';

@Controller('v1/api/test')
export class TestController {
  @Get()
  test() {
    return 'Xin chào nest js';
  }
}
