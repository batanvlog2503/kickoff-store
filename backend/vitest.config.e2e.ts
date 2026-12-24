import { defineConfig } from 'vitest/config';

// Test cả hệ thống qua HTTP: npm run test:e2e (cần Redis đang chạy)
export default defineConfig({
  test: {
    globals: true,
    include: ['test/**/*.e2e-spec.ts'],
    globalSetup: ['test/start-app.ts'],
    fileParallelism: false, // các file dùng chung một database nên chạy lần lượt
    testTimeout: 15_000,
  },
});
