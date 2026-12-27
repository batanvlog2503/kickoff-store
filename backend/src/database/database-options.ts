import { join } from 'node:path';
import type { DataSourceOptions } from 'typeorm';

// Cách kết nối database, dùng chung cho backend (app.module.ts)
// và cho lệnh tạo migration (data-source.ts)
export function getDatabaseOptions(
  read: (name: string) => string | undefined,
): DataSourceOptions {
  return {
    type: 'postgres',
    host: read('DATABASE_HOST'),
    port: Number(read('DATABASE_PORT')),
    username: read('DATABASE_USERNAME'),
    password: read('DATABASE_PASSWORD'),
    database: read('DATABASE_NAME'),

    // Supabase bắt buộc SSL. PostgreSQL chạy ở máy thì đặt DATABASE_SSL=false
    ssl:
      read('DATABASE_SSL') === 'false' ? false : { rejectUnauthorized: false },

    // Gói miễn phí của Supabase giới hạn số kết nối cùng lúc.
    // Mở một kết nối mới mất khoảng 1 giây, nên rảnh 5 phút mới đóng (mặc định 10 giây)
    extra: { max: 5, idleTimeoutMillis: 5 * 60_000, keepAlive: true },

    // Khi chạy, file này nằm ở dist/database nên tìm trong dist
    entities: [join(import.meta.dirname, '../entities/*.entity.js')],
    migrations: [join(import.meta.dirname, '../migrations/*.js')],

    // Không tự sửa bảng theo entity nữa, vì đổi tên một cột có thể làm mất dữ liệu.
    // Bảng chỉ thay đổi bằng các file trong src/migrations
    synchronize: false,
  };
}
