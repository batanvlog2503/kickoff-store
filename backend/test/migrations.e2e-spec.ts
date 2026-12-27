import { DataSource } from 'typeorm';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { DATABASE_PORT, runSql } from './helpers.js';

// Database của bộ test được tạo hoàn toàn bằng các file trong src/migrations
describe('Migration', () => {
  it('sửa entity thì phải có migration đi kèm', async () => {
    // Đọc cách kết nối từ bản đã build, vì entity và migration nằm trong dist
    const file = pathToFileURL(resolve('dist/database/database-options.js'));
    const { getDatabaseOptions } = await import(file.href);
    const settings: Record<string, string> = {
      DATABASE_HOST: '127.0.0.1',
      DATABASE_PORT: String(DATABASE_PORT),
      DATABASE_USERNAME: 'postgres',
      DATABASE_PASSWORD: 'postgres',
      DATABASE_NAME: 'postgres',
      DATABASE_SSL: 'false',
    };
    const dataSource = await new DataSource(
      getDatabaseOptions((name: string) => settings[name]),
    ).initialize();

    // log() chỉ so sánh và cho biết còn thiếu câu SQL nào, không chạy
    const missing = await dataSource.driver.createSchemaBuilder().log();
    await dataSource.destroy();
    expect(missing.upQueries.map((item) => item.query)).toEqual([]);
  });

  it('bảng nào cũng bật RLS', async () => {
    const tables = await runSql(
      "SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND NOT rowsecurity",
    );
    expect(tables).toEqual([]);
  });
});
