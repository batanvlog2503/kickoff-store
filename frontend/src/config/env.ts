// Biến môi trường, xem .env.example
export const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'
// Để trống thì không hiện nút đăng nhập Google
export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? ''
