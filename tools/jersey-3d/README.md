# Chụp ảnh áo bằng Blender

Ảnh sản phẩm mẫu không do AI vẽ và không lấy trên mạng. Python dựng một chiếc áo 3D, in họa tiết của từng đội lên vải rồi chụp lại.

| File | Việc làm |
|---|---|
| `shape.py` | Rập áo phẳng: cổ, vai, tay, gấu |
| `sew.py` | May hai mảnh vải, mặc lên người mẫu, cho vải rơi tự nhiên. Ra `shirt.blend` |
| `fabric.py` | Vẽ màu, họa tiết, số áo, huy hiệu chữ K của cửa hàng |
| `render.py` | Đặt đèn, máy quay rồi chụp sáu góc: trước, sau, nghiêng trước, nghiêng sau, cận cổ, cận tay |
| `kits.json` | Màu của 101 mẫu áo, tạo bởi `backend/scripts/seed/export-kits.mjs` |

## Chạy

Cần Python 3.11 và nên có card NVIDIA. Mọi lệnh chạy trong thư mục này, bằng Git Bash.

```bash
# Lần đầu: cài Blender dạng thư viện (khoảng 1 GB)
py -3.11 -m venv .venv
.venv/Scripts/python -m pip install bpy==4.5.18 pillow --extra-index-url https://download.blender.org/pypi/

.venv/Scripts/python sew.py      # may áo, khoảng 1,5 phút, chỉ làm một lần
.venv/Scripts/python render.py   # chụp những ảnh chưa có trong thư mục out
```

## Đổi màu một đội

1. Sửa màu trong `backend/scripts/seed/colors.mjs`.
2. Trong `backend/` chạy `node scripts/seed/export-kits.mjs`.
3. Chụp lại đội đó, ví dụ `.venv/Scripts/python render.py arsenal` (xóa ảnh cũ trong `out` trước).
4. Chép ảnh vào `backend/scripts/seed/images/`, rồi chạy `npm run seed` trong `backend/`. Áo nền `ao-thiet-ke-rieng` chỉ cần ảnh `-front`.

Máy ít RAM thì chụp từng đợt, ví dụ `MINUTES=9 .venv/Scripts/python render.py`. Chạy lại lệnh là chụp tiếp phần còn thiếu.

## Giới hạn

Ảnh chỉ mô phỏng màu và kiểu dáng, không giống áo thật từng chi tiết và không có logo đội. Khi bán thật, hãy thay bằng ảnh chụp sản phẩm ở trang admin.
