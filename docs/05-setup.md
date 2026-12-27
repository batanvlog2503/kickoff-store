# Giai đoạn 5: Khởi tạo dự án

## 1. Giai đoạn này là gì, vì sao cần

Mục tiêu: ai lấy code về cũng chạy được, và chạy **giống nhau**. Câu "máy tôi chạy được mà" thường xuất phát từ khác phiên bản, thiếu cấu hình hoặc thiếu dịch vụ.

| Công cụ | Giải quyết vấn đề gì |
|---|---|
| Git | Nhớ lịch sử, quay lại được khi hỏng |
| npm và `package-lock.json` | Mọi máy cài đúng cùng phiên bản thư viện |
| File `.env` | Tách cấu hình và mật khẩu khỏi code |
| Docker | Chạy dịch vụ như Redis mà không cần cài vào máy |

## 2. Chạy dự án từ đầu

### Bước 1: Cài công cụ

Node.js bản mới (dự án đang chạy trên Node 24), Git, Docker Desktop.

### Bước 2: Redis

```bash
docker compose up -d
```

File `docker-compose.yml` ở thư mục gốc mô tả dịch vụ cần chạy. `-d` là chạy nền.

> **Máy bạn hiện đã có một Redis cài thẳng trên Windows, đang giữ cổng 6379.** Nó đang dùng được, nên không cần chạy lệnh trên. Nếu chạy, Docker sẽ báo cổng đã bị chiếm. Hai chương trình không thể cùng nghe một cổng.

### Bước 3: Cấu hình backend

Chép `backend/src/.env.example` thành `backend/.env` rồi điền giá trị thật.

| Biến | Lấy ở đâu |
|---|---|
| `DATABASE_*` | Supabase → Connect → Transaction pooler |
| `JWT_ACCESS_SECRET` | Tự sinh chuỗi ngẫu nhiên dài, xem lệnh dưới |
| `MAIL_*` | Gmail → App password (không phải mật khẩu Gmail) |
| `GOOGLE_CLIENT_ID` | Google Cloud → Google Auth Platform → Clients. Điền cùng mã vào `VITE_GOOGLE_CLIENT_ID` của frontend |
| `BANK_*`, `SEPAY_API_KEY` | Cần khi nhận chuyển khoản, xem [giai đoạn 6](06-development.md) |

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

**`.env` không bao giờ được đưa lên git.** Lịch sử git giữ mãi: xóa file ở commit sau thì mật khẩu vẫn còn ở commit trước. Lỡ đưa lên thì phải **đổi mật khẩu**, không chỉ xóa file.

### Bước 4: Chạy backend

```bash
cd backend
npm install
npm run start:dev
```

Lần đầu, backend tự tạo bảng bằng các file trong `src/migrations`. Khởi động mất khoảng 20 giây vì database ở xa.

### Bước 5: Nạp dữ liệu mẫu

```bash
npm run seed      # 100 sản phẩm
```

### Bước 6: Tạo tài khoản admin

Đăng ký một tài khoản qua `POST /v1/api/users`, rồi:

```bash
npm run make-admin -- email-cua-ban@example.com
```

Phải đăng nhập lại, vì quyền được ghi vào token lúc đăng nhập.

### Bước 7: Chạy frontend

```bash
cd frontend
npm install
npm run dev
```

Mở `http://localhost:5173`. Cổng này cố định vì backend chỉ cho phép đúng địa chỉ trong `FRONTEND_URL`. Cơ chế trình duyệt chặn trang lạ gọi API gọi là **CORS**.

## 3. Script nạp dữ liệu hoạt động thế nào

Các file trong `backend/scripts/seed/`:

| File | Việc |
|---|---|
| `data.mjs` | 20 đội, 6 giải đấu |
| `kits.mjs` | Tạo danh sách 5 mẫu áo cho mỗi đội |
| `colors.mjs` | Màu và họa tiết của từng áo |
| `images/` | Ảnh áo chụp sẵn bằng Blender, mỗi áo 6 góc |
| `seed.mjs` | Ghép lại thành 100 sản phẩm và lưu vào database |

20 đội × 5 mẫu (sân nhà, sân khách, áo thứ ba hoặc thủ môn, mùa trước, retro) = 100 sản phẩm.

Bốn điều đáng học:

1. **Thứ tự.** Đội và mùa giải phải có trước mẫu áo, vì mẫu áo giữ khóa ngoại tới chúng.
2. **Transaction.** Lỗi giữa chừng thì `ROLLBACK`, không để lại dữ liệu dở dang.
3. **Chạy lại không trùng.** `ON CONFLICT DO NOTHING` bỏ qua dòng đã có. Tính chất này gọi là **idempotent**.
4. **Tham số `$1, $2`.** Không ghép giá trị vào chuỗi SQL. Ghép chuỗi mở đường cho **SQL injection**.

**Ảnh áo** được dựng 3D bằng Blender rồi chụp lại, không có logo đội. Cách làm ở [tools/jersey-3d](../tools/jersey-3d/README.md). Muốn dùng ảnh chụp thật thì tải lên ở trang admin.

## 4. Git: cách làm việc hằng ngày

```bash
git switch -c modules/reviews     # nhánh riêng cho mỗi việc
git add backend/src/modules/reviews
git commit -m "add product reviews"
git push -u origin modules/reviews
```

- **Nhánh** cho phép thử mà không ảnh hưởng `main`.
- **Commit nhỏ, một ý.** Khi có lỗi sẽ dễ tìm commit gây ra nó.

## 5. Lưu ý

- **Sửa entity thì phải tạo migration.** Không dùng `synchronize`, vì đổi tên cột có thể khiến TypeORM xóa cột cũ cùng dữ liệu. Cách làm: [HUONG-DAN-BACKEND.md, mục 15](../HUONG-DAN-BACKEND.md#15-migration-sửa-bảng-trong-database).
- **Supabase tự mở API cho bảng mới.** Migration nào tạo bảng thì phải bật RLS cho bảng đó. `npm run db:rls` bật cho mọi bảng còn sót.
- **Cổng 6543, không phải 5432.** Từ máy bạn, 5432 luôn bị ngắt khi đăng nhập.

## 6. Tự kiểm tra

1. Vì sao có cả `.env` lẫn `.env.example`?
2. Chạy `npm run seed` hai lần thì có 200 sản phẩm không?
3. Bạn vừa đặt quyền admin nhưng vẫn bị 403. Vì sao?

<details>
<summary>Gợi ý trả lời</summary>

1. `.env.example` lên git để người khác biết cần những biến nào. `.env` chứa giá trị thật nên ở lại máy.
2. Không, vì trùng `slug` thì bỏ qua.
3. Token cũ vẫn ghi quyền cũ. Đăng nhập lại.

</details>

Tiếp theo: [Giai đoạn 6](06-development.md).
