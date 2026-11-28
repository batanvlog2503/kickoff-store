# Báo cáo tiến độ KickOff Store

Ngày phân tích: 2026-11-28 · Nhánh: `modules/product-variants`

Phương pháp: chỉ đọc code và chạy `tsc --noEmit`. Chưa chạy `npm test`, lint hay app thật, chưa kết nối MySQL/Redis. Phần test dựa vào CLAUDE.md và số file spec, chưa mở từng file.

## 1. Tổng quan

- **Backend:** NestJS 12, ESM, TypeORM 0.3 + MySQL, khoảng 7.800 dòng (không tính spec). 17 module, 13 entity.
- **Frontend:** chưa có trong repo. `main.ts` bật CORS theo `process.env.FRONTEND_URL`.
- **Công nghệ:**
  - Auth: JWT + passport + refresh cookie.
  - Redis qua cache-manager/Keyv để lưu session và blacklist token.
  - Mail: BullMQ + nodemailer.
  - Upload: multer, `image-size`.
  - Công cụ: vitest, oxlint, prettier.
- **Tổ chức:** `src/modules/<tên>/{controller,service,module,dto,enums}`. Entity nằm riêng trong `src/entities`; guard/decorator/pipe/filter nằm ở cấp `src`.
- **Schema:** `mysql.txt` có 22 bảng, hiện có entity cho 13 bảng. `team_competitions` và `kit_images` chưa có entity (chưa xác minh là bỏ hay quên). `player_images` có entity nhưng không nằm trong danh sách 22 bảng.

## 2. Hiện trạng build

`tsc --noEmit` báo **6 lỗi**, project **chưa build được**:

- `product-variants.controller.ts` và `product-images.controller.ts` (dòng 12–14) import 3 đường dẫn không tồn tại: `../auth/guards/jwt-auth.guard.js`, `../../common/guards/roles.guard.js`, `../../common/decorators/roles.decorator.js`.
- Đường đúng: `src/guard/jwt-auth.guard.ts`, `src/guard/role.guard.ts`, `src/decorators/roles.decorators.ts`.
- Các file product-variants/product-images chưa được commit.

## 3. Bảng tiến độ theo module

| Module | Trạng thái | Đã hoàn thành | Còn thiếu | Task tiếp theo |
|---|---|---|---|---|
| **auth** | Gần xong | Login/refresh/logout, session Redis, tối đa 5 phiên/user, blacklist token, quên/đặt lại mật khẩu qua queue | Spec là stub. Chưa có endpoint đăng ký riêng (đăng ký đi qua `POST /users` công khai) | e2e cho login/refresh/logout, thêm `GET /auth/me` |
| **users** | Dở, **có lỗ hổng** | Entity, DTO có validate, bcrypt, email unique | Controller không có guard: `GET all`, `GET :id`, `PUT :id` ai cũng gọi được. `updateUser` thiếu `@Body()` nên `dto` luôn `undefined`, PUT không cập nhật gì. Hàm đổi role/status/xóa mềm đang bị comment | Thêm guard, sửa `@Body()`, tách route `/me` và admin |
| **user-addresses** | Dở, **có lỗ hổng** | Entity, tạo địa chỉ, cờ default | `GET` trả địa chỉ của mọi user, `POST :id` nhận `userId` từ URL (IDOR), không guard. Thiếu update/delete | Lấy `userId` từ JWT, thêm guard và CRUD |
| **media-assets** | Dở | Upload multer, static `/uploads/`, DTO | Chỉ `POST` có `JwtAuthGuard` (không kiểm tra role). `GET`/`DELETE :id` không guard. Route `POST products` quá riêng cho module dùng chung | `RolesGuard` ADMIN cho upload/xóa, đổi tên route |
| **seasons** | Có CRUD | Entity, DTO, controller, service | Route ghi không guard, spec stub | Guard ADMIN cho POST/PATCH/DELETE |
| **competitions** | Có CRUD | Entity, enum, DTO, slug | Như seasons | Như seasons |
| **teams** | Có CRUD | Entity, enum, query DTO, slug | Như seasons. Chưa có entity `team_competitions` | Như seasons, quyết định số phận `team_competitions` |
| **players** | Có CRUD | Entity, DTO, query DTO, slug | Như seasons | Như seasons |
| **player-images** | Có CRUD | Entity nối với media, interceptor gắn dữ liệu asset | Không guard | Guard ADMIN |
| **kit-designs** | Có CRUD | Entity, route public + admin | Không guard. **Bug route**: `@Get(':id')` (dòng 49) khai báo trước `@Get('admin')` (dòng 58) nên `GET /admin` bị `:id` bắt | Đưa route `admin` lên trước `:id`, thêm guard |
| **kit-players** | Có CRUD | Quan hệ kit ↔ player, route public/admin | Không guard | Thêm guard |
| **products** | Có CRUD, **guard bị tắt** | Entity có enum type/status, slug unique, route public/admin, xóa có xử lý lỗi FK | `@UseGuards`/`@Roles` bị comment ở 5 route admin. Cùng lỗi thứ tự route `:id` (dòng 51) trước `admin` (dòng 60). Entity để status mặc định `ACTIVE`, SQL ghi `DRAFT`; `kit_design_id` entity dùng RESTRICT, SQL dùng `SET NULL`. Thông báo lỗi nhắc "đánh giá" nhưng chưa có bảng nào tham chiếu | Bật guard, sửa thứ tự route, chốt `status` mặc định |
| **product-variants** | Dở, **không build được** | Entity với unique combo, `color=''`, DTO, `adjustStock` atomic bằng một câu `UPDATE`, route public/admin có guard | 3 import sai (mục 2). `adjustStock` gọi `getEntity` trước `UPDATE` (thừa một query). Chưa có `inventory_movements` | Sửa import, chạy build, commit |
| **product-images** | Dở, **không build được** | Entity, reorder, route admin có guard | Cùng 3 import sai. Chưa kiểm tra transaction primary/reorder lúc chạy | Sửa import, test luồng ảnh chính |
| **mail / queue** | Xong phần reset password | BullMQ processor, template mail | `mail.controller` và `queue.controller` không có prefix `v1/api` | Xóa hoặc khóa controller debug |
| **test** | Rác | Dùng để thử guard | `TestModule` vẫn nằm trong `AppModule` | Gỡ khỏi `AppModule` trước khi deploy |
| **carts, cart_items** | Chưa bắt đầu | SQL trong `mysql.txt` | Chưa có entity/module | Xem roadmap |
| **orders, order_items** | Chưa bắt đầu | SQL và quy tắc trong `database.txt` | Chưa có gì | Xem roadmap |
| **payments (SePay)** | Chưa bắt đầu | Thiết kế trong `addPayment.txt` | Chưa có gì | Làm sau orders |
| **wishlists, reviews, custom_designs, try_on_jobs** | Chưa bắt đầu | Chỉ có SQL | Chưa có gì | Để sau cùng |
| **dashboard** | Chưa bắt đầu | Không có | Không có | Để sau cùng |

## 4. Chất lượng code

**Làm tốt**
- Cấu trúc module nhất quán; entity tách riêng, có comment SQL kèm theo.
- DTO response dùng `@Expose()` với `excludeExtraneousValues`, không lộ `passwordHash`.
- Quản lý phiên tốt: session trong Redis, `JwtStrategy.validate` từ chối token có session đã thu hồi, có blacklist.
- `decimalTransformer`, trick `color=''` cho UNIQUE, `adjustStock` atomic đều đúng hướng.
- Chuyển product sang ARCHIVED thay vì xóa cứng là hợp lý.

**Lỗi tiềm ẩn và vấn đề kiến trúc**
1. **Phân quyền gần như chưa có.** Chỉ product-variants, product-images và `auth/logout` có guard. Route ghi của seasons, competitions, teams, players, kit-*, player-images, products, users, user-addresses và `GET`/`DELETE` của media-assets đều mở.
2. **IDOR** ở user-addresses và `GET /users/:id`.
3. **Thứ tự route** `:id` trước `admin` ở kit-designs và products (kết luận từ đọc code, chưa chạy thử).
4. **Validation pipe tự viết** trả về `value` gốc, không whitelist, không transform. Các service dùng `Object.assign(entity, dto)` và `users.create` spread nguyên body, nên có rủi ro mass-assignment (ví dụ `role`, `status`). Chưa thử bằng request thật nên chưa xác nhận khai thác được.
5. **`synchronize: true` + `logging: true`** trên mọi môi trường. Khi có dữ liệu thật, đổi entity có thể làm mất dữ liệu.
6. **Cache hard-code** `redis://localhost:6379` trong `app.module.ts`, bỏ qua `REDIS_HOST`.
7. **CORS:** CLAUDE.md nói mặc định `http://localhost:5173`, nhưng `main.ts` không có default; nếu thiếu `FRONTEND_URL` thì `origin` là `undefined`. Mặc định đó chỉ nằm trong `.env.example`.
8. **Dọn dẹp:** `AppModule` còn `TestModule`, controller debug mail/queue, `import { error } from 'console'` thừa trong validation pipe, `product-*.controller.ts` dùng `"` thay vì `'`.

**Cần refactor:** gom việc gắn guard (`@UseGuards` ở cấp class cho nhóm admin), đổi pipe sang whitelist, tách controller admin khỏi public.

**Test:** theo CLAUDE.md, các `*.spec.ts` đều là stub "should be defined" và hầu hết không biên dịch được DI; `test/app.e2e-spec.ts` còn là mẫu hello-world. Gần như chưa có test thật. Chưa chạy vitest nên không xác nhận số test pass/fail.

## 5. Tiến độ nghiệp vụ

| Nghiệp vụ | Mức độ | Ghi chú |
|---|---|---|
| Product catalog | ~70% | CRUD đủ cho season/competition/team/player/kit/product/media, thiếu guard và có lỗi route. Chưa xác minh tìm kiếm/lọc/phân trang của products |
| Variants và stock | ~50% | Entity và `adjustStock` đúng thiết kế nhưng không build được. Chưa có `inventory_movements`, chưa có giữ hàng lúc checkout |
| Cart | 0% | Không có entity |
| Checkout | 0% | Không có |
| Order | 0% | Không có entity. Cần snapshot trong `order_items` và trừ kho cùng transaction |
| Payment SePay | 0% | Chỉ có tài liệu thiết kế |
| Authentication | ~80% | Session và refresh tốt. Thiếu endpoint đăng ký riêng, test; xác minh email chưa xác minh được |
| Authorization | ~15% | `RolesGuard` có sẵn nhưng gần như chưa được gắn |
| Admin management | ~30% | CRUD catalog có nhưng không được bảo vệ. Quản lý user/role/status bị comment. Chưa có dashboard |

## 6. Roadmap

**Giai đoạn hiện tại:** hoàn thiện catalog, sắp sang bán hàng. Chưa nên viết cart/order khi nền chưa an toàn.

**Thứ tự ưu tiên**
1. **Làm cho build chạy:** sửa 3 import ở 2 controller, chạy `tsc`/lint, commit nhánh `product-variants`.
2. **Khóa quyền admin** cho toàn bộ route ghi và sửa IDOR của users/user-addresses, trước khi thêm module mới (các module sau sẽ copy mẫu hiện tại).
3. **Sửa thứ tự route** `admin` trước `:id` ở kit-designs và products; sửa `@Body()` của `PUT /users/:id`.
4. **Đổi validation pipe** sang whitelist (hoặc map DTO tường minh) để chặn mass-assignment.
5. **Viết test thật** cho auth, `adjustStock`, products thay cho spec stub.
6. **Chốt quyết định schema** (bên dưới), rồi mới làm cart, orders, payments.

**Cần chốt sớm để khỏi sửa DB về sau**
- Tắt `synchronize`, chuyển sang migration trước khi có dữ liệu thật.
- Thêm `inventory_movements` cùng lúc với orders (mọi thay đổi tồn kho đều có lịch sử).
- Chốt cart theo user hay guest, và mô hình giữ hàng (trừ khi tạo đơn hay khi thanh toán xong).
- Chốt `products.status` mặc định (entity `ACTIVE`, SQL `DRAFT`) và `kit_design_id` (`RESTRICT` hay `SET NULL`).
- Quyết định `team_competitions` và `kit_images` có làm không.
- `order_items` lưu snapshot (tên, size, SKU, giá). Payment chỉ chuyển "đã thanh toán" sau khi xác minh webhook SePay (số tiền, mã thanh toán, `sepay_transaction_id` unique).

## Chưa xác minh được

- Nội dung thật từng file spec.
- Hành vi runtime (không chạy app, không kết nối MySQL/Redis), kể cả thứ tự route thực tế.
- Logic chi tiết của products service (filter/phân trang).
