# Giai đoạn 10: Tài liệu và bảo trì

## 1. Giai đoạn này là gì, vì sao cần

Phần mềm sống lâu hơn trí nhớ của người viết. Ba tháng nữa bạn cũng sẽ là "người mới" với chính dự án này. **Bảo trì** là giữ cho hệ thống chạy đúng sau khi ra mắt: cập nhật thư viện, sửa lỗi, sao lưu.

CI/CD, logging và monitoring được bỏ khỏi giai đoạn này vì chưa học tới.

## 2. Áp dụng vào KickOff Store

### 2.1. Mỗi tài liệu cho một người đọc

| Tài liệu | Ai đọc | Trả lời câu hỏi |
|---|---|---|
| [`README.md`](../README.md) | Người mới tải dự án | Làm sao chạy được trong 10 phút? |
| [`docs/api.md`](api.md) | Người viết frontend | Gọi API nào, cần quyền gì? |
| Swagger `/docs` | Như trên, khi muốn thử ngay | Gửi gì, nhận gì? |
| `docs/01` đến `10` | Người học | Vì sao làm như vậy? |
| [`frontend/STRUCTURE.md`](../frontend/STRUCTURE.md) | Người sửa giao diện | File này ở đâu, làm gì? |
| `CLAUDE.md` | Trợ lý AI | Quy ước nào dễ làm sai? |

**Swagger** được tạo tự động từ controller và DTO nên luôn khớp code. Chạy backend rồi mở <http://localhost:3000/docs>. Đăng nhập, chép `accessToken`, bấm Authorize để thử các API cần quyền. Nó tắt ở production để không đưa bản đồ API cho người lạ.

### 2.2. Viết comment thế nào

Code nói **làm gì**, comment nói **vì sao**.

```ts
// Tệ: lặp lại code
// Gán số lượng bằng 1
quantity = 1;

// Tốt: người đọc không tự đoán được
// Khóa nút để bấm hai lần không thành hai đơn
setSending(true);
```

### 2.3. Lịch bảo trì

| Khi nào | Việc | Lệnh hoặc nơi làm |
|---|---|---|
| Mỗi tuần | Xem giao dịch cần xử lý tay | Trang admin, mục Payments, `REVIEW_REQUIRED` |
| Mỗi tuần | Xem áo sắp hết | Trang admin, Overview, LOW STOCK |
| Mỗi tháng | Tìm thư viện có lỗ hổng | `npm audit` |
| Mỗi tháng | Xem bản cập nhật | `npm outdated` |
| Mỗi tháng | Sao lưu database, thử khôi phục | Supabase, mục Database |
| Khi thêm bảng | Bật RLS | `npm run db:rls` |

Bản sao lưu chưa từng thử khôi phục thì chưa chắc là bản sao lưu.

### 2.4. Cập nhật thư viện an toàn

1. Tạo nhánh mới.
2. Cập nhật **từng** thư viện. Số đầu tăng (`5.x` lên `6.x`) là có thay đổi phá vỡ code cũ, đọc hướng dẫn trước.
3. Chạy `npm run build`, `npm test`, `npm run test:e2e`.
4. Xanh hết thì gộp vào nhánh chính.

Không chạy `npm audit fix --force` khi chưa đọc: nó có thể nhảy phiên bản lớn và làm hỏng dự án.

### 2.5. Sửa một lỗi

1. **Tái hiện**: bấm gì thì lỗi?
2. **Viết test** thất bại vì lỗi đó.
3. **Sửa** tới khi test xanh.
4. **Commit** ghi rõ nguyên nhân.

Nhờ bước 2, lỗi cũ quay lại là biết ngay.

## 3. Những gì còn thiếu

| Việc | Ghi chú |
|---|---|
| Ảnh áo thật | Đang dùng hình vẽ bằng code, thay ở trang admin |
| Giới hạn đăng nhập sai | `@nestjs/throttler` |
| Migration | Cần trước khi có dữ liệu khách thật |
| Hoàn tiền | Đơn trả rồi mà hủy: admin tự chuyển lại tiền |
| Mã giảm giá, thiết kế áo riêng, thử áo bằng AI | Có trong `database.txt`, chưa làm |

## 4. Tự kiểm tra

1. Đưa `README.md` cho một người bạn. Họ có chạy được mà không hỏi bạn không?
2. Đổi phí ship thì phải sửa những file nào, tài liệu nào?

<details>
<summary>Gợi ý câu 2</summary>

`backend/src/modules/orders/orders.service.ts`, `frontend/src/utils/cartTotals.ts`, `frontend/src/mocks/info.ts`, và test trong `orders.e2e-spec.ts`.

</details>
