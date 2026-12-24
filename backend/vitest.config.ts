import { defineConfig } from 'vitest/config';

// Test nhỏ, chạy nhanh, không cần database: npm test
export default defineConfig({
  test: {
    globals: true,
    include: ['src/**/*.spec.ts'],
    // Decorator của NestJS cần thư viện này được nạp trước
    setupFiles: ['reflect-metadata'],
  },
});
