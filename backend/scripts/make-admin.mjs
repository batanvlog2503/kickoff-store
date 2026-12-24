// Cho một tài khoản đã đăng ký thành admin
// Chạy: npm run make-admin -- email@example.com
import pg from 'pg'

const email = process.argv[2]?.toLowerCase()
if (!email) {
  console.error('Thiếu email. Ví dụ: npm run make-admin -- email@example.com')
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
const result = await client.query("UPDATE users SET role = 'ADMIN' WHERE email = $1", [email])
await client.end()

console.log(
  result.rowCount === 1
    ? `${email} đã là admin. Hãy đăng nhập lại để nhận quyền mới.`
    : `Không có tài khoản ${email}. Hãy đăng ký trước.`,
)
