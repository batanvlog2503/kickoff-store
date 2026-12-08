import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Backend chỉ cho CORS đúng cổng 5173 (FRONTEND_URL), nên không tự nhảy sang cổng khác
  server: { port: 5173, strictPort: true },
})
