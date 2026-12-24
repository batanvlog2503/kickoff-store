import { Injectable } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { DataSource } from 'typeorm';
import { DashboardResponseDto } from './dto/dashboard.response.dto.js';

const LOW_STOCK_FROM = 5; // còn từ 5 áo trở xuống là sắp hết

// Thống kê cần cộng dồn nhiều dòng, nên viết SQL để database tính.
// Lấy hết đơn về rồi cộng bằng JavaScript sẽ rất chậm khi có nhiều đơn.
@Injectable()
export class DashboardService {
  constructor(private readonly dataSource: DataSource) {}

  async getOverview(): Promise<DashboardResponseDto> {
    const [totals, lowStock, last14Days, topProducts] = await Promise.all([
      this.getTotals(),
      this.countLowStock(),
      this.getLast14Days(),
      this.getTopProducts(),
    ]);

    return plainToInstance(
      DashboardResponseDto,
      { ...totals, lowStockCount: lowStock, last14Days, topProducts },
      { excludeExtraneousValues: true },
    );
  }

  private async getTotals() {
    const [row] = await this.dataSource.query(`
      SELECT
        COALESCE(SUM(total_amount) FILTER (WHERE payment_status = 'PAID'), 0) AS revenue,
        COUNT(*) FILTER (WHERE status <> 'CANCELLED') AS orders,
        COALESCE(AVG(total_amount) FILTER (WHERE status <> 'CANCELLED'), 0) AS average
      FROM orders
    `);
    // PostgreSQL trả số lớn dưới dạng chuỗi nên phải đổi bằng Number()
    return {
      totalRevenue: Number(row.revenue),
      orderCount: Number(row.orders),
      averageOrder: Math.round(Number(row.average)),
    };
  }

  private async countLowStock(): Promise<number> {
    const [row] = await this.dataSource.query(
      'SELECT COUNT(*) AS total FROM product_variants WHERE is_active AND stock_quantity <= $1',
      [LOW_STOCK_FROM],
    );
    return Number(row.total);
  }

  // generate_series tạo đủ 14 ngày, nên ngày không có đơn vẫn hiện số 0
  private async getLast14Days() {
    const rows = await this.dataSource.query(`
      SELECT to_char(day, 'YYYY-MM-DD') AS date, COALESCE(SUM(o.total_amount), 0) AS revenue
      FROM generate_series(
        (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date - 13,
        (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date,
        interval '1 day'
      ) AS day
      LEFT JOIN orders o
        ON (o.placed_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date = day::date
        AND o.payment_status = 'PAID'
      GROUP BY day
      ORDER BY day
    `);
    return rows.map((row: { date: string; revenue: string }) => ({
      date: row.date,
      revenue: Number(row.revenue),
    }));
  }

  private async getTopProducts() {
    const rows = await this.dataSource.query(`
      SELECT i.product_name AS name, SUM(i.quantity) AS sold, SUM(i.line_total) AS revenue
      FROM order_items i
      JOIN orders o ON o.id = i.order_id
      WHERE o.status NOT IN ('CANCELLED', 'RETURNED')
      GROUP BY i.product_name
      ORDER BY sold DESC, name
      LIMIT 4
    `);
    return rows.map(
      (row: { name: string; sold: string; revenue: string }) => ({
        name: row.name,
        sold: Number(row.sold),
        revenue: Number(row.revenue),
      }),
    );
  }
}
