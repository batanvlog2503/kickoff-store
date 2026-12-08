# KickOff Store - Frontend

React + Vite + TypeScript. Cần backend chạy ở http://localhost:3000.

```bash
npm install
npm run dev     # http://localhost:5173
npm run build
npm run lint
```

## Cấu trúc

```
src/
  api/          gọi backend (client.ts dùng chung, mỗi nhóm API một file)
  components/   dùng ở nhiều trang: common/, layout/, product/
  config/       biến môi trường
  hooks/        state dùng chung: giỏ hàng, yêu thích
  mocks/        dữ liệu giả của bản demo
  pages/        mỗi màn một thư mục, kèm các phần chỉ màn đó dùng
  styles/       CSS theo từng phần (thứ tự import trong index.css quan trọng)
  types/        kiểu dữ liệu
  utils/        hàm tiện ích
```

Hiện giao diện chạy bằng `mocks/`, chưa gọi `api/`.
