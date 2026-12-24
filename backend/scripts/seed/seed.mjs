// Nạp 100 sản phẩm mẫu vào database trong file .env
// Chạy: npm run seed
// Chạy lại nhiều lần vẫn an toàn: dòng nào đã có (trùng slug, sku...) thì bỏ qua
import { mkdir, writeFile } from 'node:fs/promises'
import pg from 'pg'
import { competitions, teams } from './data.mjs'
import { drawJersey, teamColors } from './jersey.mjs'

const BASE_URL = process.env.APP_URL || 'http://localhost:3000'
const IMAGE_FOLDER = 'products/seed' // nằm trong backend/uploads

const client = new pg.Client({
  host: process.env.DATABASE_HOST,
  port: Number(process.env.DATABASE_PORT),
  user: process.env.DATABASE_USERNAME,
  password: process.env.DATABASE_PASSWORD,
  database: process.env.DATABASE_NAME,
  ssl: process.env.DATABASE_SSL === 'false' ? false : { rejectUnauthorized: false },
})

// "AC Milan" -> "ac-milan"
const toSlug = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-')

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

// 5 mẫu áo của một đội
function getKits(team) {
  const [name, teamType, , , , competition, manufacturer, retroYear] = team
  const thirdKit = teamType === 'CLUB' ? ['Third', 'THIRD'] : ['Goalkeeper', 'GOALKEEPER']
  const kits = [
    { label: 'Home', kitType: 'HOME', year: 2025 },
    { label: 'Away', kitType: 'AWAY', year: 2025 },
    { label: thirdKit[0], kitType: thirdKit[1], year: 2025 },
    { label: 'Home', kitType: 'HOME', year: 2024 },
    { label: 'Retro Home', kitType: 'HOME', year: retroYear, retro: true },
  ]
  return kits.map((kit) => {
    const season = `${kit.year}-${kit.year + 1}`
    const fullName = `${name} ${kit.label} ${season}`
    return {
      ...kit,
      season,
      team: name,
      competition,
      name: fullName,
      slug: toSlug(fullName),
      // Chỉ ghi hãng cho mùa mới nhất, các mùa cũ để trống vì chưa kiểm chứng
      manufacturer: kit.year === 2025 ? manufacturer : null,
    }
  })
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

// Vẽ mặt trước, mặt sau cho từng áo, lưu thành file .svg
// Trả về các dòng để thêm vào bảng media_assets
async function createImages(kits) {
  await mkdir(`uploads/${IMAGE_FOLDER}`, { recursive: true })
  const rows = []

  for (const kit of kits) {
    const [home, away, third] = teamColors[kit.team]
    const colors = { HOME: home, AWAY: away }[kit.kitType] ?? third

    for (const side of ['front', 'back']) {
      const filename = `${kit.slug}-${side}.svg`
      const svg = drawJersey(colors, {
        side,
        retro: kit.retro,
        lastSeason: kit.year === 2024,
        number: kit.kitType === 'GOALKEEPER' ? 1 : 10,
      })
      await writeFile(`uploads/${IMAGE_FOLDER}/${filename}`, svg)
      rows.push({
        storage_key: `${IMAGE_FOLDER}/${filename}`,
        public_url: `${BASE_URL}/uploads/${IMAGE_FOLDER}/${filename}`,
        original_filename: filename,
        mime_type: 'image/svg+xml',
        file_size: Buffer.byteLength(svg),
        width: 900,
        height: 900,
      })
    }
  }
  return rows
}

// Một sản phẩm phiên bản CUSTOM. Giá và tồn kho của áo khách tự thiết kế lấy từ đây
async function insertCustomProduct() {
  const slug = 'ao-thiet-ke-rieng'
  const storageKey = `${IMAGE_FOLDER}/${slug}.svg`
  const svg = drawJersey(['#111111', '#e21b2d', '#e21b2d', 'sash'])
  await writeFile(`uploads/${storageKey}`, svg)
  await insertMany('media_assets', [{
    storage_key: storageKey,
    public_url: `${BASE_URL}/uploads/${storageKey}`,
    original_filename: `${slug}.svg`,
    mime_type: 'image/svg+xml',
    file_size: Buffer.byteLength(svg),
    width: 900,
    height: 900,
  }])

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
    media_asset_id: mediaIds.get(storageKey),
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
  await insertMany('media_assets', await createImages(kits))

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

  // Bước 5: Gắn ảnh cho sản phẩm mẫu nào chưa có ảnh
  const mediaIds = await getIds('media_assets', 'storage_key')
  const productIds = await getIds('products', 'slug')
  const hasImage = new Set((await getIds('product_images', 'product_id')).keys())
  const images = kits
    .map((kit) => ({ kit, productId: productIds.get(`ao-${kit.slug}`) }))
    .filter(({ productId }) => !hasImage.has(productId))
    .flatMap(({ kit, productId }) =>
      ['front', 'back'].map((side, i) => ({
        product_id: productId,
        media_asset_id: mediaIds.get(`${IMAGE_FOLDER}/${kit.slug}-${side}.svg`),
        image_type: i === 0 ? 'MAIN' : 'GALLERY',
        sort_order: i,
        is_primary: i === 0,
      })),
    )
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
} catch (error) {
  await client.query('ROLLBACK')
  console.error('Nạp dữ liệu thất bại, đã hoàn tác:', error.message)
  process.exitCode = 1
} finally {
  await client.end()
}
