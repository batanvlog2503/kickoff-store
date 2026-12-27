# Hướng dẫn chạy KickOff Store

Có 3 cách chạy, chọn một:

| Cách | Khi nào dùng | Mở web ở |
|---|---|---|
| [A. Chạy bằng npm](#a-chạy-bằng-npm-dùng-hằng-ngày) | **Đang code**, sửa là thấy ngay | <http://localhost:5173> |
| [C. Docker ở máy](#c-chạy-cả-dự-án-bằng-docker-ở-máy) | Thử bản đóng gói trước khi đưa lên mạng | <https://localhost> |
| [D. Docker trên máy chủ](#d-chạy-trên-máy-chủ) | Cho khách dùng thật | `https://ten-mien-cua-ban` |

Phần B nói riêng về Redis. Database nằm trên Supabase nên cách nào cũng cần có mạng.

Các lệnh dưới đây gõ trong PowerShell, bắt đầu từ thư mục gốc `kickoff-store`.

## A. Chạy bằng npm (dùng hằng ngày)

### Lần đầu tiên

Cần có Node.js 24 và Redis (phần B).

**Bước 1: tạo file cấu hình.** Máy đã có `backend/.env` thì bỏ qua, chép đè là mất cấu hình cũ.

```powershell
copy backend\src\.env.example backend\.env
copy frontend\.env.example frontend\.env
```

Mở `backend/.env` và điền giá trị thật. Lấy từng giá trị ở đâu: xem [docs/05-setup.md](docs/05-setup.md).

**Bước 2: cài thư viện.**

```powershell
cd backend
npm install
cd ..\frontend
npm install
cd ..
```

**Bước 3: nạp dữ liệu mẫu**, chỉ khi database còn trống. Chạy backend một lần trước (xem ngay dưới) để nó tạo bảng, rồi mở terminal khác:

```powershell
cd backend
npm run seed
```

### Những lần sau

Mở **hai terminal**, để yên cả hai trong lúc dùng web.

Terminal 1, backend:

```powershell
cd backend
npm run start:dev
```

Terminal 2, frontend:

```powershell
cd frontend
npm run dev
```

Chờ khoảng 20 giây cho backend nối tới Supabase, rồi mở <http://localhost:5173>.

| Địa chỉ | Là gì |
|---|---|
| <http://localhost:5173> | Trang web |
| <http://localhost:5173/admin> | Trang admin, cần tài khoản admin |
| <http://localhost:3000/docs> | Danh sách API, thử trực tiếp được |

**Tắt:** bấm `Ctrl + C` ở từng terminal.

**Tạo admin:** đăng ký trên web, chạy lệnh dưới, rồi đăng xuất và đăng nhập lại.

```powershell
cd backend
npm run make-admin -- email-cua-ban@example.com
```

## B. Redis

Redis giữ phiên đăng nhập và hàng đợi gửi mail. Không có Redis thì không đăng nhập được.

**Kiểm tra Redis đã chạy chưa** (PowerShell):

```powershell
Test-NetConnection localhost -Port 6379
```

- `TcpTestSucceeded : True`: đã có, không cần làm gì thêm.
- `False`: mở Docker Desktop, chờ nó chạy xong rồi gõ:

```powershell
docker compose up -d     # bật Redis
docker compose down      # tắt Redis, dữ liệu vẫn còn
```

File được dùng là `docker-compose.yml`, trong đó chỉ có Redis.

## C. Chạy cả dự án bằng Docker ở máy

Docker chạy ba container: `web` (React và Caddy), `backend` (NestJS), `redis`.

> Bản này vẫn dùng **database Supabase ghi trong `.env.production`**. Điền database đang dùng thì đơn hàng tạo ở đây là đơn thật trong đó.

**Bước 1: chuẩn bị.**

- Mở Docker Desktop, chờ báo đang chạy.
- Tắt backend đang chạy bằng npm, vì trùng cổng 3000. Cổng 80 và 443 cũng phải trống.
- Docker tốn nhiều RAM, nên đóng bớt chương trình khác.

**Bước 2: tạo file cấu hình.**

```powershell
copy .env.production.example .env.production
```

Mở `.env.production` và sửa:

- `DOMAIN=localhost`
- Các dòng còn lại chép từ `backend/.env`.

File này chứa mật khẩu, đã được chặn khỏi git. Đừng gửi cho ai.

**Bước 3: đóng gói và chạy.** Lần đầu mất vài phút.

```powershell
docker compose -f docker-compose.prod.yml -f docker-compose.local.yml --env-file .env.production up -d --build
```

`docker-compose.local.yml` chỉ thêm phần cần khi chạy ở máy: mở cổng 3000 và dùng ảnh sẵn có trong `backend/uploads`.

**Bước 4:** mở <https://localhost>. Trình duyệt báo "không an toàn" vì chứng chỉ do máy bạn tự tạo. Bấm **Nâng cao**, rồi **Tiếp tục truy cập**.

Muốn thử nút Google ở đây thì thêm `https://localhost` vào Authorized JavaScript origins trong Google Cloud.

### Các lệnh hay dùng

Lệnh dài, nên đặt tên ngắn `dc` trước. Tên này mất khi đóng terminal.

```powershell
function dc { docker compose -f docker-compose.prod.yml -f docker-compose.local.yml --env-file .env.production @args }
```

| Lệnh | Việc |
|---|---|
| `dc ps` | Xem container nào đang chạy |
| `dc logs backend` | Xem lỗi của backend |
| `dc restart backend` | Khởi động lại backend |
| `dc up -d --build` | Sửa code xong, đóng gói và chạy lại |
| `dc down` | Tắt hết, dữ liệu vẫn còn |

Đừng gõ `dc down -v`: chữ `-v` xóa luôn dữ liệu đã lưu trong Docker.

## D. Chạy trên máy chủ

Giống phần C nhưng `DOMAIN` là tên miền thật và **không** kèm `docker-compose.local.yml`:

```bash
docker compose -f docker-compose.prod.yml --env-file .env.production up -d --build
```

Làm đủ các bước (tên miền, ảnh, admin, SePay) theo [docs/09-deployment.md](docs/09-deployment.md).

## E. Sửa bảng trong database

Backend khởi động thì tự chạy các file trong `backend/src/migrations`. Sửa entity xong phải tạo file mới, nếu không database không đổi:

```powershell
cd backend
npm run migration:generate -- src/migrations/TenThayDoi
```

Tắt backend trước khi chạy lệnh này, và đọc file vừa tạo trước khi bật lại. Giải thích từng bước: [HUONG-DAN-BACKEND.md, mục 15](HUONG-DAN-BACKEND.md#15-migration-sửa-bảng-trong-database).

## Gặp lỗi thì xem ở đây

| Hiện tượng | Cách xử lý |
|---|---|
| Mất hết ảnh, chỉ còn chữ | Backend chưa chạy hoặc đang khởi động. Chờ 20 giây rồi F5 |
| "Không kết nối được máy chủ" | Backend chưa chạy, xem terminal 1 |
| `column ... does not exist` | Đã sửa entity mà chưa tạo migration, xem phần E |
| Khách mới không đặt được hàng | Chưa bấm link trong thư xác nhận. Không có thư thì xem các dòng `MAIL_` trong `.env` |
| `ECONNREFUSED 127.0.0.1:6379` | Chưa có Redis, xem phần B |
| `EADDRINUSE` hoặc `port is already allocated` | Cổng đang bị chương trình khác dùng, tắt chương trình đó |
| `failed to connect to the docker API` | Chưa mở Docker Desktop |
| Vào `/admin` bị đẩy về trang chủ | Chưa có quyền admin, hoặc chưa đăng nhập lại sau khi cấp quyền |
| Sửa `.env` mà không thấy đổi | Tắt rồi chạy lại. Với Docker thì chạy lại lệnh ở bước 3 |
