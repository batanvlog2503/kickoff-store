import { Expose, Type } from 'class-transformer';

export class DailyRevenueDto {
  @Expose() date: string; // YYYY-MM-DD
  @Expose() revenue: number;
}

export class TopProductDto {
  @Expose() name: string;
  @Expose() sold: number;
  @Expose() revenue: number;
}

export class DashboardResponseDto {
  @Expose() totalRevenue: number; // chỉ tính đơn đã thanh toán
  @Expose() orderCount: number; // không tính đơn đã hủy
  @Expose() averageOrder: number;
  @Expose() lowStockCount: number;

  @Expose()
  @Type(() => DailyRevenueDto)
  last14Days: DailyRevenueDto[];

  @Expose()
  @Type(() => TopProductDto)
  topProducts: TopProductDto[];
}
