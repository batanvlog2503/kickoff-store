import { ValueTransformer } from 'typeorm';

export const decimalTransformer: ValueTransformer = {
  to: (value?: number | null) => value,
  from: (value?: string | null) => (value == null ? null : Number(value)),
};



// Tưởng tượng trong database kickoff_store, giá áo lưu ở cột price DECIMAL(12,2) là 150.00.

// Khi Node.js / TypeORM đọc giá trị này từ PostgreSQL lên code, driver thường trả về dạng chữ (string): "150.00", chứ không phải số (number): 150.

// from (DB → Code): Khi lấy dữ liệu từ DB lên, thấy giá là "150.00" (hoặc null) thì đổi sang số 150 (hoặc null) để code dùng cho dễ.

// to (Code → DB): Khi lưu dữ liệu từ code xuống DB, giữ nguyên số bạn truyền vào (ví dụ 150) để DB lưu xuống cột DECIMAL.