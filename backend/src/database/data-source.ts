import { DataSource } from 'typeorm';
import { getDatabaseOptions } from './database-options.js';

// Chỉ dùng cho lệnh npm run migration:generate. Backend không dùng file này
export default new DataSource(getDatabaseOptions((name) => process.env[name]));
