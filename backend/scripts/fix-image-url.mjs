// Sửa lại link của tất cả ảnh theo APP_URL.
// Cần chạy khi đổi địa chỉ backend, ví dụ từ http://localhost:3000 sang tên miền thật
import pg from 'pg'

const baseUrl = process.env.APP_URL
if (!baseUrl) {
  console.error('Thiếu APP_URL. Ví dụ: APP_URL=https://kickoff.example.com')
  process.exit(1)
}

const client = new pg.Client({
  host: process.env.DATABASE_HOST,
  port: Number(process.env.DATABASE_PORT),
  user: process.env.DATABASE_USERNAME,
  password: process.env.DATABASE_PASSWORD,
  database: process.env.DATABASE_NAME,
  ssl: process.env.DATABASE_SSL === 'false' ? false : { rejectUnauthorized: false },
})
await client.connect()
const result = await client.query(
  "UPDATE media_assets SET public_url = $1 || '/uploads/' || storage_key",
  [baseUrl],
)
await client.end()
console.log(`Đã sửa ${result.rowCount} ảnh thành ${baseUrl}/uploads/...`)
console.log('Backend đang chạy thì chạy lại nó, để web bỏ danh sách áo đã lưu trong Redis')
