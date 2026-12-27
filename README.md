# KickOff Store

Cửa hàng bán áo bóng đá: khách xem áo, in tên và số, đặt hàng, trả tiền khi nhận hoặc chuyển khoản qua mã QR. Admin quản lý sản phẩm, kho, ảnh và đơn hàng.

| Phần | Công nghệ | Thư mục |
|---|---|---|
| Giao diện | React, TypeScript, Vite | `frontend/` |
| API | NestJS, TypeORM | `backend/` |
| Database | PostgreSQL trên Supabase | |
| Phiên đăng nhập, hàng đợi mail | Redis | |

## Chạy ở máy

Hướng dẫn từng bước, cả cách chạy bằng Docker: [HUONG-DAN-CHAY.md](HUONG-DAN-CHAY.md).

Cần Node.js 24, một project Supabase, và Redis.

```bash
# 1. Redis (bỏ qua nếu máy đã có Redis ở cổng 6379)
docker compose up -d

# 2. Backend: http://localhost:3000
cd backend
npm install
cp src/.env.example .env     # rồi điền thông tin
npm run start:dev

# 3. Lần đầu, mở cửa sổ khác: bảo vệ bảng và nạp 100 áo mẫu và áo nền để tự thiết kế
cd backend
npm run db:rls
npm run seed

# 4. Frontend: http://localhost:5173
cd frontend
npm install
npm run dev
```

**Vào trang admin:** đăng ký trên web, chạy `npm run make-admin -- email-cua-ban` trong `backend/`, đăng xuất rồi đăng nhập lại, mở `/admin`.

## Kiểm tra

```bash
cd backend && npm test && npm run test:e2e
cd frontend && npm run lint && npm run build
```

`test:e2e` dùng database tạm trong RAM, không đụng tới Supabase.

## Tài liệu

- Giải thích code: [backend](HUONG-DAN-BACKEND.md), [frontend](HUONG-DAN-FRONTEND.md)
- [Lộ trình 10 giai đoạn](docs/README.md)
- [Danh sách API](docs/api.md), hoặc Swagger tại <http://localhost:3000/docs>
- [Cấu trúc frontend](frontend/STRUCTURE.md)
- [Triển khai](docs/09-deployment.md)
