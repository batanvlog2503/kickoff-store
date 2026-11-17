import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../guard/jwt-auth.guard.js';
import { Roles } from '../../decorators/roles.decorators.js';
import { UserRole } from '../users/enums/user.enum.js';
import { RolesGuard } from '../../guard/role.guard.js';

@Controller('v1/api/test')
export class TestController {
  @Get()
  @Roles(UserRole.ADMIN)
  @UseGuards(JwtAuthGuard, RolesGuard)
  test() {
    return 'Xin chào nest js';
  }
}
