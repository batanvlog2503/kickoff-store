# Mẫu JSON API – KickOff Store

File lưu các JSON mẫu đã dùng để thử API, chia theo module. Khi thêm mẫu mới, thêm vào đúng mục module (hoặc tạo mục `##` mới).

Mục lục: [products](#products) · [product-variants](#product-variants) · [media-assets](#media-assets) · [product-images](#product-images)

---

## products

Route: `/v1/api/products`

### GET danh sách sản phẩm (response mẫu: Liverpool Home 2024-2025)

```json
{
    "status": true,
    "code": 200,
    "data": {
        "items": [
            {
                "id": "1",
                "name": "Liverpool Home Jersey 2024-2025",
                "slug": "liverpool-home-jersey-2024-2025",
                "description": "Áo sân nhà Liverpool mùa giải 2024-2025. Thiết kế Nike màu đỏ, lấy cảm hứng từ bộ áo năm 1984, với họa tiết YNWA.",
                "productType": "JERSEY",
                "status": "ACTIVE",
                "isFeatured": true,
                "createdAt": "2026-11-25T03:37:17.643Z",
                "kitDesign": {
                    "id": "1",
                    "name": "Liverpool Home 24/25",
                    "slug": "liverpool-home-24-25",
                    "kitType": "HOME",
                    "designType": "OFFICIAL",
                    "manufacturer": "Nike",
                    "releaseYear": 2024,
                    "description": "Áo sân nhà Liverpool mùa giải 2024-2025",
                    "isPublished": true,
                    "team": {
                        "id": "5",
                        "name": "Liverpool",
                        "slug": "liverpool",
                        "teamType": "CLUB",
                        "country": "England",
                        "city": "Liverpool",
                        "foundedYear": 1892,
                        "description": null,
                        "isActive": true,
                        "logoAsset": null
                    },
                    "season": {
                        "id": "2",
                        "name": "2024/2025",
                        "startYear": 2024,
                        "endYear": 2025
                    },
                    "competition": {
                        "id": "1",
                        "name": "Premier League",
                        "slug": "premier-league",
                        "country": "England",
                        "competitionType": "LEAGUE",
                        "description": "Giải bóng đá chuyên nghiệp cấp cao nhất của Anh.",
                        "isActive": true
                    }
                }
            }
        ],
        "total": 1,
        "page": 1,
        "limit": 20
    },
    "message": "Lấy danh sách sản phẩm thành công",
    "timestamp": "2026-11-28T14:11:29.647Z"
}
```

---

## product-variants

Route tạo: `POST /v1/api/product-variants/products/:productId/variants`
(ví dụ `:productId` = `1`, tức Liverpool Home Jersey 2024-2025)

Quy tắc của `CreateProductVariantDto`:
- `sku` (bắt buộc): chữ HOA, số, dấu `-`, tối đa 100 ký tự.
- `size` (bắt buộc, tối đa 20 ký tự), `price` (bắt buộc, từ 0, tối đa 2 chữ số thập phân).
- `versionType`: `FAN` | `PLAYER` | `RETRO` | `CUSTOM` (mặc định `FAN`).
- `sleeveType`: `SHORT` | `LONG` | `NA` (mặc định `SHORT`).
- `compareAtPrice` phải lớn hơn `price`. `color` không gửi thì lưu `''`.
- `stockQuantity`: số nguyên 0 – 1.000.000. `isActive` mặc định `true`.

### POST tạo variant – tối thiểu

```json
{
  "sku": "LIV-HOME-2425-M",
  "size": "M",
  "price": 1290000
}
```

### POST tạo variant – áo fan, tay ngắn, có giá gốc

```json
{
  "sku": "LIV-HOME-2425-FAN-L-RED",
  "versionType": "FAN",
  "size": "L",
  "color": "RED",
  "sleeveType": "SHORT",
  "price": 1190000,
  "compareAtPrice": 1390000,
  "stockQuantity": 50,
  "isActive": true
}
```

### POST tạo variant – phiên bản cầu thủ, tay dài

```json
{
  "sku": "LIV-HOME-2425-PLAYER-XL-RED-LS",
  "versionType": "PLAYER",
  "size": "XL",
  "color": "RED",
  "sleeveType": "LONG",
  "price": 1890000,
  "compareAtPrice": 2190000,
  "stockQuantity": 20
}
```

### POST tạo variant – retro, tạm ẩn

```json
{
  "sku": "LIV-RETRO-1984-M-RED",
  "versionType": "RETRO",
  "size": "M",
  "color": "RED",
  "sleeveType": "SHORT",
  "price": 1590000,
  "stockQuantity": 0,
  "isActive": false
}
```

### POST tạo variant – mẫu SAI để thử validation (400)

Sai vì `sku` có chữ thường và `price` quá 2 chữ số thập phân. Nếu sửa hai lỗi đó, `compareAtPrice` nhỏ hơn `price` vẫn bị trả 400.

```json
{
  "sku": "liv-home-m",
  "size": "M",
  "price": 1290000.555,
  "compareAtPrice": 1000000
}
```

### Response mong đợi khi tạo variant (201)

Dựng theo `ProductVariantResponseDto`, chưa gọi API thật nên field phụ có thể khác.

```json
{
  "status": true,
  "code": 201,
  "data": {
    "product": { "id": "1", "name": "Liverpool Home Jersey 2024-2025", "slug": "liverpool-home-jersey-2024-2025" },
    "id": "1",
    "sku": "LIV-HOME-2425-FAN-L-RED",
    "versionType": "FAN",
    "size": "L",
    "color": "RED",
    "sleeveType": "SHORT",
    "price": 1190000,
    "compareAtPrice": 1390000,
    "stockQuantity": 50,
    "isActive": true
  },
  "message": "Tạo biến thể thành công"
}
```

Lưu ý: trùng `sku` hoặc trùng tổ hợp (`versionType` + `size` + `color` + `sleeveType`) sẽ nhận 409.

---

## media-assets

Route upload: `POST /v1/api/media-assets/products`

**Không phải JSON** mà là `multipart/form-data`. Server tự tạo bản ghi `media_assets` và trả về id để dùng ở `product-images`.

| Mục | Giá trị |
|---|---|
| Header | `Authorization: Bearer <accessToken>` (route có `JwtAuthGuard`) |
| Body | `form-data` |
| Tên field | `images` (kiểu File, đúng tên này) |
| Số file | Tối đa 10 file mỗi lần |
| Định dạng | JPEG, PNG, WebP; mỗi file tối đa 5MB |

### POST upload ảnh (curl)

```bash
curl -X POST http://localhost:3000/v1/api/media-assets/products \
  -H "Authorization: Bearer <accessToken>" \
  -F "images=@liverpool-home-front.jpg" \
  -F "images=@liverpool-home-back.jpg"
```

Trong Postman: Body → form-data → key `images`, đổi kiểu Text thành **File**, có thể thêm nhiều dòng cùng key `images`.

### Response mong đợi khi upload

Dựng theo `MediaAssetResponseDto`, chưa gọi API thật nên phần bọc ngoài và id có thể khác.

```json
[
  {
    "id": "1",
    "publicUrl": "http://localhost:3000/uploads/products/3f2a9c10-7b1e-4d55-a1c2-9e8f0a6b1d77.jpg",
    "originalFilename": "liverpool-home-front.jpg",
    "mimeType": "image/jpeg",
    "fileSize": 245760,
    "width": 1200,
    "height": 1200,
    "createdAt": "2026-11-29T03:10:00.000Z"
  },
  {
    "id": "2",
    "publicUrl": "http://localhost:3000/uploads/products/b81d4e22-0c6a-4f19-8d3e-5a7c2e90f4a1.jpg",
    "originalFilename": "liverpool-home-back.jpg",
    "mimeType": "image/jpeg",
    "fileSize": 198400,
    "width": 1200,
    "height": 1200,
    "createdAt": "2026-11-29T03:10:00.000Z"
  }
]
```

---

## product-images
http://localhost:3000/v1/api/product-images/products/1/images
Route tạo: `POST /v1/api/product-images/products/:productId/images`
(ví dụ `:productId` = `1`, tức Liverpool Home Jersey 2024-2025)

Quy tắc của `CreateProductImageDto`:
- `mediaAssetId` (bắt buộc): chuỗi số, là id lấy từ bước upload `media-assets`.
- `imageType`: `MAIN` | `GALLERY` | `DETAIL` | `PLAYER` | `OTHER` (mặc định `GALLERY`).
- `isPrimary`: `true`/`false`. Ảnh đầu tiên của sản phẩm tự thành primary.
- Mỗi sản phẩm chỉ có **một** ảnh `MAIN` (tạo thêm thì 409).
- `imageType` (loại ảnh) và `isPrimary` (ảnh hiển thị đầu tiên) là hai thứ độc lập, phải tự đặt cả hai.

### Bộ ảnh mẫu Liverpool Home 24/25 (mediaAssetId từ 5 đến 11)

Gửi theo thứ tự 1 → 7 để `sortOrder` là 0 đến 6 khớp với bảng. Id trong `media_assets` phải thật sự là 5 đến 11, nếu khác thì sửa `mediaAssetId`.

| Thứ tự | Ảnh | `mediaAssetId` | `imageType` | `isPrimary` |
|---|---|---|---|---|
| 1 | Mặt trước | 5 | `MAIN` | `true` |
| 2 | Mặt sau | 6 | `GALLERY` | `false` |
| 3 | Người mẫu mặc | 7 | `GALLERY` | `false` |
| 4 | Cận cảnh huy hiệu | 8 | `DETAIL` | `false` |
| 5 | Cận cảnh họa tiết YNWA | 9 | `DETAIL` | `false` |
| 6 | Salah mặc áo | 10 | `PLAYER` | `false` |
| 7 | Bảng size | 11 | `OTHER` | `false` |

### POST 1 – mặt trước, MAIN, primary

```json
{
  "mediaAssetId": "5",
  "imageType": "MAIN",
  "isPrimary": true
}
```

### POST 2 – mặt sau, GALLERY

```json
{
  "mediaAssetId": "6",
  "imageType": "GALLERY",
  "isPrimary": false
}
```

### POST 3 – người mẫu mặc, GALLERY

```json
{
  "mediaAssetId": "7",
  "imageType": "GALLERY",
  "isPrimary": false
}
```

### POST 4 – cận cảnh huy hiệu, DETAIL

```json
{
  "mediaAssetId": "8",
  "imageType": "DETAIL",
  "isPrimary": false
}
```

### POST 5 – cận cảnh họa tiết YNWA, DETAIL

```json
{
  "mediaAssetId": "9",
  "imageType": "DETAIL",
  "isPrimary": false
}
```

### POST 6 – Salah mặc áo, PLAYER

```json
{
  "mediaAssetId": "10",
  "imageType": "PLAYER",
  "isPrimary": false
}
```

### POST 7 – bảng size, OTHER

```json
{
  "mediaAssetId": "11",
  "imageType": "OTHER",
  "isPrimary": false
}
```

### POST tối thiểu (chỉ field bắt buộc, loại mặc định GALLERY)

```json
{
  "mediaAssetId": "6"
}
```

### POST mẫu SAI để thử validation (400)

Sai vì `mediaAssetId` không phải chuỗi số và `imageType` không thuộc enum.

```json
{
  "mediaAssetId": "abc",
  "imageType": "FRONT"
}
```

### Response mong đợi khi tạo ảnh (201)

Dựng theo `ProductImageResponseDto`, chưa gọi API thật.

```json
{
  "status": true,
  "code": 201,
  "data": {
    "id": "1",
    "imageType": "MAIN",
    "sortOrder": 0,
    "isPrimary": true,
    "mediaAsset": {
      "id": "5",
      "publicUrl": "http://localhost:3000/uploads/products/3f2a9c10-7b1e-4d55-a1c2-9e8f0a6b1d77.jpg",
      "originalFilename": "liverpool-home-front.jpg",
      "mimeType": "image/jpeg",
      "fileSize": 245760,
      "width": 1200,
      "height": 1200,
      "createdAt": "2026-11-29T03:10:00.000Z"
    }
  },
  "message": "Thêm ảnh sản phẩm thành công"
}
```

Lưu ý:
- `mediaAssetId` là **chuỗi** (có dấu nháy), không phải số.
- Nếu `mediaAssetId` không tồn tại, hiện có thể nhận 500 thay vì 404 do lỗi thiếu `await` ở `checkAsset` (chưa sửa).
- Đã có ảnh `MAIN` cho sản phẩm 1 thì POST 1 sẽ bị 409.
