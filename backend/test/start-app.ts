// Chạy một lần trước tất cả test: bật database tạm rồi bật backend nối vào đó.
// Database nằm trong RAM, tắt là mất, nên không bao giờ đụng tới Supabase.
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import { spawn } from 'node:child_process';
import { Redis } from 'ioredis';
import {
  APP_PORT,
  BASE_URL,
  DATABASE_PORT,
  FAKE_MAIL_PORT,
  FAKE_SEPAY_PORT,
  SEPAY_KEY,
} from './helpers.js';

// Ngăn số 15 của Redis, tách khỏi ngăn số 0 mà bạn dùng khi code
const REDIS_URL = 'redis://127.0.0.1:6379/15';

export default async function startApp() {
  // Bước 0: xóa phiên đăng nhập và bộ đếm của lần test trước
  const redis = new Redis(REDIS_URL);
  await redis.flushdb();
  await redis.quit();

  // Bước 1: PGlite là PostgreSQL thật, thu nhỏ để chạy trong Node.js
  const database = await PGlite.create();
  const server = new PGLiteSocketServer({
    db: database,
    port: DATABASE_PORT,
    host: '127.0.0.1',
    maxConnections: 20,
  });
  await server.start();

  // Bước 2: chạy bản đã build. Biến đặt ở đây được ưu tiên hơn file .env
  const app = spawn(process.execPath, ['dist/main.js'], {
    stdio: ['ignore', 'ignore', 'inherit'],
    env: {
      ...process.env,
      PORT: String(APP_PORT),
      DATABASE_HOST: '127.0.0.1',
      DATABASE_PORT: String(DATABASE_PORT),
      DATABASE_USERNAME: 'postgres',
      DATABASE_PASSWORD: 'postgres',
      DATABASE_NAME: 'postgres',
      DATABASE_SSL: 'false',
      JWT_ACCESS_SECRET: 'chi-dung-de-test',
      REDIS_URL,
      MAIL_HOST: '127.0.0.1', // máy chủ mail giả, không gửi thư thật
      MAIL_PORT: String(FAKE_MAIL_PORT),
      MAIL_USER: 'test',
      MAIL_PASS: 'test',
      MAIL_FROM: 'shop@example.com',
      FRONTEND_URL: 'http://localhost:5173',
      SEPAY_API_KEY: SEPAY_KEY,
      SEPAY_API_TOKEN: 'token-test',
      SEPAY_API_URL: `http://127.0.0.1:${FAKE_SEPAY_PORT}`, // không hỏi SePay thật
      GOOGLE_CLIENT_ID: 'client-test',
      BANK_NAME: 'MBBank',
      BANK_ACCOUNT_NUMBER: '123456789',
    },
  });

  async function stop() {
    app.kill();
    await server.stop();
    await database.close();
  }

  // Bước 3: chờ tới khi backend trả lời
  for (let i = 0; i < 100; i++) {
    try {
      await fetch(`${BASE_URL}/seasons`);
      return stop; // vitest gọi hàm này sau khi test xong
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 300));
    }
  }
  await stop();
  throw new Error('Backend không chạy. Kiểm tra Redis đã bật chưa.');
}
