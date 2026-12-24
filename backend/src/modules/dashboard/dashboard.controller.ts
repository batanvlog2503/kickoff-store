import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiResponse, TApiResponse } from '../../common/api-response.js';
import { JwtAuthGuard } from '../../guard/jwt-auth.guard.js';
import { RolesGuard } from '../../guard/role.guard.js';
import { Roles } from '../../decorators/roles.decorators.js';
import { UserRole } from '../users/enums/user.enum.js';
import { DashboardService } from './dashboard.service.js';
import { DashboardResponseDto } from './dto/dashboard.response.dto.js';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@Controller('v1/api/dashboard')
export class DashboardController {
  constructor(private readonly service: DashboardService) {}

  @Get()
  async getOverview(): Promise<TApiResponse<DashboardResponseDto>> {
    const result = await this.service.getOverview();
    return ApiResponse.ok(result, 'Lấy thống kê thành công');
  }
}
