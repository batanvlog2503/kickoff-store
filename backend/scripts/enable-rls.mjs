// Bật Row Level Security cho mọi bảng chưa bật.
// Supabase tự mở API công khai cho các bảng, bật RLS thì API đó không đọc được dữ liệu nữa.
// Backend vẫn chạy bình thường vì nó kết nối bằng tài khoản chủ của bảng.
// Chạy sau khi thêm entity mới: npm run db:rls
import pg from 'pg'

const client = new pg.Client({
  host: process.env.DATABASE_HOST,
  port: Number(process.env.DATABASE_PORT),
  user: process.env.DATABASE_USERNAME,
  password: process.env.DATABASE_PASSWORD,
  database: process.env.DATABASE_NAME,
  ssl: process.env.DATABASE_SSL === 'false' ? false : { rejectUnauthorized: false },
})
await client.connect()

const { rows } = await client.query(
  "SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND NOT rowsecurity",
)
for (const { tablename } of rows) {
  await client.query(`ALTER TABLE public."${tablename}" ENABLE ROW LEVEL SECURITY`)
  console.log('Đã bật RLS:', tablename)
}
if (rows.length === 0) console.log('Mọi bảng đều đã bật RLS')

await client.end()
