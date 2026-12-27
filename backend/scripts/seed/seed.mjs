// Nạp 100 sản phẩm mẫu vào database trong file .env
// Chạy: npm run seed
// Chạy lại nhiều lần vẫn an toàn: dòng nào đã có (trùng slug, sku...) thì bỏ qua
import { copyFile, mkdir, stat } from 'node:fs/promises'
import pg from 'pg'
import { competitions, teams } from './data.mjs'
import { getKits, toSlug } from './kits.mjs'

const BASE_URL = process.env.APP_URL || 'http://localhost:3000'
const IMAGE_FOLDER = 'products/seed' // nằm trong backend/uploads
const PHOTO_FOLDER = 'scripts/seed/images' // ảnh gốc, chụp bằng Blender (tools/jersey-3d)

// Sáu ảnh của mỗi áo, xếp theo thứ tự hiện trên web
const VIEWS = ['front', 'back', 'angle', 'angle-back', 'collar', 'sleeve']

const client = new pg.Client({
  host: process.env.DATABASE_HOST,
  port: Number(process.env.DATABASE_PORT),
  user: process.env.DATABASE_USERNAME,
  password: process.env.DATABASE_PASSWORD,
  database: process.env.DATABASE_NAME,
  ssl: process.env.DATABASE_SSL === 'false' ? false : { rejectUnauthorized: false },
})

// Thêm nhiều dòng bằng MỘT câu INSERT cho nhanh, vì database ở xa.
// Trả về những dòng vừa được thêm mới
async function insertMany(table, rows) {
  const added = []
  const columns = Object.keys(rows[0] ?? {})

  // PostgreSQL giới hạn số tham số mỗi câu nên chia thành từng nhóm 200 dòng
  for (let start = 0; start < rows.length; start += 200) {
    const group = rows.slice(start, start + 200)
    const values = []
    const lines = group.map((row) => {
      const marks = columns.map((column) => `$${values.push(row[column])}`)
      return `(${marks.join(', ')})`
    })
    const result = await client.query(
      `INSERT INTO ${table} (${columns.join(', ')}) VALUES ${lines.join(', ')}
       ON CONFLICT DO NOTHING RETURNING *`,
      values,
    )
    added.push(...result.rows)
  }
  return added
}

// Tạo bảng tra: từ slug (hoặc name) ra id
async function getIds(table, column) {
  const result = await client.query(`SELECT id, ${column} AS key FROM ${table}`)
  return new Map(result.rows.map((row) => [row.key, row.id]))
}

// Các lựa chọn size, phiên bản, giá, tồn kho của một sản phẩm
function getVariants(kit, productId, index) {
  const versions = kit.retro ? ['RETRO'] : ['FAN', 'PLAYER']
  const sizes = kit.retro ? ['M', 'L', 'XL', 'XXL'] : ['S', 'M', 'L', 'XL']
  const basePrice = { FAN: 650000, PLAYER: 990000, RETRO: 850000 }

  return versions.flatMap((version, v) =>
    sizes.map((size, s) => {
      const price = basePrice[version] + (index % 5) * 30000
      const isOnSale = kit.year === 2024
      return {
        product_id: productId,
        sku: `${kit.slug}-${version}-${size}`.toUpperCase(),
        version_type: version,
        size,
        price,
        compare_at_price: isOnSale ? price + 200000 : null,
        // Từ 0 đến 24, để có cả trường hợp hết hàng
        stock_quantity: (index * 7 + v * 5 + s * 3) % 25,
      }
    }),
  )
}

// Chép ảnh mẫu vào uploads, trả về dòng để thêm vào bảng media_assets
async function copyPhoto(name) {
  const filename = `${name}.webp`
  await copyFile(`${PHOTO_FOLDER}/${filename}`, `uploads/${IMAGE_FOLDER}/${filename}`)
  const { size } = await stat(`${PHOTO_FOLDER}/${filename}`)
  return {
    storage_key: `${IMAGE_FOLDER}/${filename}`,
    public_url: `${BASE_URL}/uploads/${IMAGE_FOLDER}/${filename}`,
    original_filename: filename,
    mime_type: 'image/webp',
    file_size: size,
    width: 1000,
    height: 1000,
  }
}

// Áo nền trước đây chỉ có một hình nên tên file không có chữ -front
const getOldName = (name) =>
  name.replace('ao-thiet-ke-rieng-front', 'ao-thiet-ke-rieng').replace('.webp', '.svg')

// Bản cũ dùng hình vẽ .svg. Đổi các dòng đó sang ảnh .webp cùng tên,
// nhờ vậy sản phẩm đang có tự nhận ảnh mới. Ảnh admin tự tải lên không bị đụng tới
async function replaceOldDrawings(photos) {
  const result = await client.query(
    'SELECT storage_key FROM media_assets WHERE storage_key LIKE $1',
    [`${IMAGE_FOLDER}/%.svg`],
  )
  const oldNames = new Set(result.rows.map((row) => row.storage_key))

  for (const photo of photos) {
    if (!oldNames.has(getOldName(photo.storage_key))) continue
    await client.query(
      `UPDATE media_assets
       SET storage_key = $1, public_url = $2, original_filename = $3,
           mime_type = $4, file_size = $5, width = $6, height = $7
       WHERE storage_key = $8`,
      [...Object.values(photo), getOldName(photo.storage_key)],
    )
  }
}

// Một sản phẩm phiên bản CUSTOM. Giá và tồn kho của áo khách tự thiết kế lấy từ đây
async function insertCustomProduct() {
  const slug = 'ao-thiet-ke-rieng'
  const [product] = await insertMany('products', [{
    name: 'Áo thiết kế riêng',
    slug,
    description: 'Tự chọn màu, họa tiết, tên và số.',
    created_at: new Date('2025-01-01'), // cũ nhất nên nằm cuối danh sách
  }])
  if (!product) return // đã có từ lần chạy trước

  await insertMany('product_variants', ['S', 'M', 'L', 'XL', 'XXL'].map((size) => ({
    product_id: product.id,
    sku: `CUSTOM-${size}`,
    version_type: 'CUSTOM',
    size,
    price: 750000,
    stock_quantity: 50,
  })))
  const mediaIds = await getIds('media_assets', 'storage_key')
  await insertMany('product_images', [{
    product_id: product.id,
    media_asset_id: mediaIds.get(`${IMAGE_FOLDER}/${slug}-front.webp`),
    image_type: 'MAIN',
    sort_order: 0,
    is_primary: true,
  }])
}

async function seed() {
  // Bước 1: Dữ liệu nền, không phụ thuộc bảng nào
  await insertMany('competitions', competitions.map(([slug, name, country, type]) => ({
    slug, name, country, competition_type: type,
  })))
  await insertMany('teams', teams.map(([name, type, country, city, year]) => ({
    name, slug: toSlug(name), team_type: type, country, city, founded_year: year,
  })))

  const kits = teams.flatMap(getKits)
  const seasonNames = [...new Set(kits.map((kit) => kit.season))]
  await insertMany('seasons', seasonNames.map((name) => ({
    name, start_year: Number(name.slice(0, 4)), end_year: Number(name.slice(5)),
  })))

  // Ảnh: mỗi áo sáu góc, áo nền của trang tự thiết kế chỉ cần mặt trước
  const names = kits.flatMap((kit) => VIEWS.map((view) => `${kit.slug}-${view}`))
  names.push('ao-thiet-ke-rieng-front')
  await mkdir(`uploads/${IMAGE_FOLDER}`, { recursive: true })
  const photos = await Promise.all(names.map(copyPhoto))
  await replaceOldDrawings(photos)
  await insertMany('media_assets', photos)

  // Bước 2: Mẫu áo, cần id của đội, mùa, giải
  const teamIds = await getIds('teams', 'slug')
  const seasonIds = await getIds('seasons', 'name')
  const competitionIds = await getIds('competitions', 'slug')
  await insertMany('kit_designs', kits.map((kit) => ({
    team_id: teamIds.get(toSlug(kit.team)),
    season_id: seasonIds.get(kit.season),
    competition_id: competitionIds.get(kit.competition),
    name: kit.name,
    slug: kit.slug,
    kit_type: kit.kitType,
    design_type: kit.retro ? 'RETRO' : 'OFFICIAL',
    manufacturer: kit.manufacturer,
    release_year: kit.year,
    is_published: true,
  })))

  // Bước 3: Sản phẩm, cần id của mẫu áo
  const kitIds = await getIds('kit_designs', 'slug')
  const now = Date.now()
  const newProducts = await insertMany('products', kits.map((kit, index) => ({
    kit_design_id: kitIds.get(kit.slug),
    name: `Áo ${kit.name}`,
    slug: `ao-${kit.slug}`,
    description: `Áo đấu ${kit.team}, mùa giải ${kit.season}. Dữ liệu mẫu để học và chạy thử.`,
    is_featured: index % 10 === 0,
    // Mỗi sản phẩm cách nhau 1 phút để sắp xếp "mới nhất" có thứ tự rõ ràng
    created_at: new Date(now - index * 60000),
  })))

  // Bước 4: Biến thể, chỉ làm cho sản phẩm vừa được thêm
  const variants = newProducts.flatMap((product) => {
    const index = kits.findIndex((kit) => `ao-${kit.slug}` === product.slug)
    return getVariants(kits[index], product.id, index)
  })
  await insertMany('product_variants', variants)

  // Bước 5: Gắn ảnh. Chỉ thêm ảnh còn thiếu cho áo đang dùng ảnh mẫu.
  // Áo mà admin đã gỡ hết ảnh mẫu để thay ảnh thật thì để yên
  const mediaIds = await getIds('media_assets', 'storage_key')
  const productIds = await getIds('products', 'slug')
  const links = await client.query('SELECT product_id, media_asset_id FROM product_images')
  const linked = new Set(links.rows.map((row) => `${row.product_id}-${row.media_asset_id}`))
  const hasImage = new Set(links.rows.map((row) => row.product_id))

  const images = kits.flatMap((kit) => {
    const productId = productIds.get(`ao-${kit.slug}`)
    const mediaId = (view) => mediaIds.get(`${IMAGE_FOLDER}/${kit.slug}-${view}.webp`)
    const usesSample = VIEWS.some((view) => linked.has(`${productId}-${mediaId(view)}`))
    if (hasImage.has(productId) && !usesSample) return []

    return VIEWS.map((view, i) => ({
      product_id: productId,
      media_asset_id: mediaId(view),
      image_type: ['MAIN', 'GALLERY', 'GALLERY', 'GALLERY', 'DETAIL', 'DETAIL'][i],
      sort_order: i,
      is_primary: i === 0 && !hasImage.has(productId),
    })).filter((image) => !linked.has(`${productId}-${image.media_asset_id}`))
  })
  await insertMany('product_images', images)

  // Bước 6: Sản phẩm nền cho trang tự thiết kế áo
  await insertCustomProduct()

  console.log(`Thêm mới: ${newProducts.length} sản phẩm, ${variants.length} biến thể, ${images.length} ảnh`)
}

await client.connect()
try {
  // Transaction: hoặc thêm được tất cả, hoặc không thêm gì
  await client.query('BEGIN')
  await seed()
  await client.query('COMMIT')
  console.log('Backend đang chạy thì chạy lại nó, để web bỏ danh sách áo đã lưu trong Redis')
} catch (error) {
  await client.query('ROLLBACK')
  console.error('Nạp dữ liệu thất bại, đã hoàn tác:', error.message)
  process.exitCode = 1
} finally {
  await client.end()
}
