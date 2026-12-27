# Giai đoạn 9: Triển khai

## 1. Giai đoạn này là gì, vì sao cần

Triển khai (deploy) là đưa hệ thống từ máy bạn lên một máy luôn bật, có địa chỉ công khai.

`localhost` là "chính máy này". Người khác mở `localhost:5173` sẽ thấy máy của họ, không phải máy bạn.

> **Trạng thái:** các file deploy đã có và đã chạy thử bằng Docker trên máy. **Chưa đưa lên Internet**, vì cần máy chủ và tên miền của bạn.

## 2. Áp dụng vào KickOff Store

```mermaid
flowchart LR
  K[Khách] -->|HTTPS| C[Caddy<br/>frontend/Caddyfile]
  C -->|/v1/api, /uploads| B[NestJS]
  C -->|còn lại| F[File React đã build]
  B --> R[(Redis)]
  B --> S[(Supabase)]
  Y[SePay] -->|webhook HTTPS| C
```

| File | Việc |
|---|---|
| `backend/Dockerfile` | Cách đóng gói backend |
| `frontend/Dockerfile` | Build React rồi đặt vào Caddy |
| `frontend/Caddyfile` | HTTPS, chuyển request |
| `docker-compose.prod.yml` | Chạy cả ba cùng nhau |
| `.env.production.example` | Mẫu biến môi trường |

### 2.1. Các khái niệm

- **Docker image**: gói gồm code, thư viện và Node.js. Chạy ở đâu cũng giống nhau.
- **Container**: một image đang chạy. Xóa container là mất file bên trong.
- **Volume**: nơi chứa dữ liệu nằm ngoài container. Ảnh tải lên, dữ liệu Redis và chứng chỉ HTTPS nằm ở đây nên build lại không mất.
- **Reverse proxy**: người đứng cửa nhận mọi request rồi chuyển vào trong. Ở đây là Caddy.
- **HTTPS**: mã hóa đường truyền. Không có nó, người cùng mạng wifi đọc được mật khẩu. Caddy tự xin và gia hạn chứng chỉ.

### 2.2. Bạn cần chuẩn bị

1. Một máy chủ Linux (VPS) khoảng 2 GB RAM, đã cài Docker.
2. Một tên miền, tạo bản ghi **A** trỏ về IP của máy chủ.
3. Mở cổng 80 và 443.

### 2.3. Các bước

```bash
# 1. Trên máy chủ: lấy code
git clone <repo> kickoff && cd kickoff

# 2. Điền bí mật
cp .env.production.example .env.production
nano .env.production

# 3. Build và chạy
docker compose -f docker-compose.prod.yml --env-file .env.production up -d --build

# 4. Kiểm tra
docker compose -f docker-compose.prod.yml --env-file .env.production ps
curl https://<tên-miền>/v1/api/seasons
```

Từ đây, `DC` là viết tắt của `docker compose -f docker-compose.prod.yml --env-file .env.production`.

```bash
# 5. Ảnh áo mẫu: vẽ lại vào volume của máy chủ, rồi sửa link localhost trong database
DC exec backend node scripts/seed/seed.mjs
DC exec backend node scripts/fix-image-url.mjs

# 6. Cho tài khoản của bạn làm admin (đăng ký trên web trước)
DC exec backend node scripts/make-admin.mjs email-cua-ban@example.com
```

**Bước 5 sửa link trong database chung.** Nếu máy bạn cũng dùng database đó, ảnh ở máy sẽ lấy từ máy chủ. Cách tốt hơn: tạo **một project Supabase riêng cho production**, để lúc học làm hỏng dữ liệu cũng không ảnh hưởng cửa hàng.

Database mới không cần làm gì thêm: backend khởi động thì tự tạo bảng và bật RLS bằng các file migration.

### 2.4. SePay

Có HTTPS rồi thì đặt webhook ở SePay thành `https://<tên-miền>/v1/api/payments/webhooks/sepay`, xác thực kiểu API Key, dùng đúng giá trị `SEPAY_API_KEY`. Chuyển thử một đơn nhỏ rồi xem mục Payments ở trang admin.

### 2.5. Cập nhật và quay lại bản cũ

```bash
git pull && DC up -d --build                 # cập nhật
git checkout <commit-cũ> && DC up -d --build  # quay lại
```

Quay lại code cũ **không** hoàn tác migration. Thêm cột thì code cũ vẫn chạy. Còn trước khi xóa hoặc đổi tên cột, hãy sao lưu database.

## 3. Vì sao làm theo cách này

- **Vì sao một tên miền cho cả web và API?** Không vướng CORS và cookie giữa hai trang.
- **Vì sao Dockerfile có hai giai đoạn?** Giai đoạn build cần TypeScript, giai đoạn chạy thì không. Bỏ đi cho nhẹ.
- **Vì sao Redis và backend không mở cổng?** Chỉ Caddy cần gọi chúng. Redis mở ra Internet mà không có mật khẩu sẽ bị chiếm rất nhanh.
- **Vì sao dùng migration, không dùng `synchronize`?** `synchronize` sửa bảng cho khớp entity. Đổi tên một cột, nó có thể **xóa cột cũ cùng dữ liệu**. Migration là file đọc và sửa được trước khi chạy.
- **Vì sao không dùng Vercel hay Render miễn phí?** Dùng được, nhưng ổ đĩa của chúng thường không giữ file, ảnh tải lên sẽ mất. Khi đó phải chuyển ảnh sang nơi lưu riêng như Supabase Storage.

## 4. Trước khi mở cửa hàng

- [ ] Đổi mật khẩu database Supabase, dùng mật khẩu khác lúc học
- [ ] Thêm `https://tên-miền` vào Authorized JavaScript origins của Google Client, rồi bấm Publish app
- [ ] `JWT_ACCESS_SECRET` và `SEPAY_API_KEY` là chuỗi ngẫu nhiên mới, khác trên máy
- [ ] `.env.production` không nằm trong git (`git status` không thấy nó)
- [ ] Mở `/docs` phải **không** thấy Swagger
- [ ] Đặt thử một đơn COD và một đơn chuyển khoản
- [ ] Biết cách sao lưu database (gói miễn phí của Supabase có thể không tự sao lưu, hãy kiểm tra gói của bạn)

## 5. Lỗi người mới hay gặp

| Hiện tượng | Nguyên nhân |
|---|---|
| Caddy không xin được HTTPS | Tên miền chưa trỏ đúng IP, hoặc cổng 80 bị chặn |
| Web gọi API về tên miền cũ | `VITE_API_URL` được ghi lúc build, đổi tên miền phải build lại |
| Ảnh hiện vỡ | Chưa chạy `fix-image-url`, link còn là `localhost:3000` |
| Backend tự tắt rồi bật liên tục | Sai biến môi trường, xem `DC logs backend` |

## 6. Tự kiểm tra

1. Xóa container `backend` rồi tạo lại. Ảnh tải lên có mất không, vì sao?
2. Vì sao `REDIS_URL` là `redis://redis:6379` mà không phải `localhost`?
3. Vì sao F5 ở `/shop` không bị lỗi 404?

<details>
<summary>Gợi ý trả lời</summary>

1. Không, ảnh nằm trong volume `uploads`.
2. `localhost` bên trong container là chính container đó. Docker Compose cho gọi nhau bằng tên service.
3. `try_files` trong Caddyfile trả về `index.html`, React Router đọc URL rồi hiện đúng trang.

</details>

Tiếp theo: [giai đoạn 10, tài liệu và bảo trì](10-documentation.md).
