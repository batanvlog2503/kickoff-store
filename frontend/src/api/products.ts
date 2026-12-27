import type { Product, Version } from '../types/product.ts'
import { apiGet } from './client.ts'

// Dữ liệu đúng như backend trả về
type ApiProduct = {
  id: string
  name: string
  description: string | null
  isFeatured: boolean
  createdAt: string
  kitDesign: {
    kitType: string
    designType: string
    releaseYear: number | null
    team: { name: string; teamType: 'CLUB' | 'NATIONAL' }
    season: { name: string } | null
  } | null
  variants: {
    id: string
    versionType: Version
    size: string
    price: number
    compareAtPrice: number | null
    inStock: boolean
  }[]
  imageUrls: string[]
}

const kitNames: Record<string, string> = {
  HOME: 'Home',
  AWAY: 'Away',
  THIRD: 'Third Kit',
  GOALKEEPER: 'Goalkeeper',
  SPECIAL: 'Special',
}

function getTag(product: ApiProduct) {
  if (product.kitDesign?.designType === 'RETRO') return 'RETRO'
  if (product.variants.some((variant) => variant.compareAtPrice !== null)) return 'SALE'
  if (product.isFeatured) return 'FEATURED'
  return ''
}

// Đổi dữ liệu API sang dạng giao diện cần. Backend đổi tên trường thì chỉ sửa ở đây
function toProduct(item: ApiProduct): Product {
  const kit = item.kitDesign
  const prices = item.variants.map((variant) => variant.price)

  return {
    id: item.id,
    name: item.name,
    club: kit?.team.name ?? 'KickOff',
    season: kit?.season?.name ?? '',
    description: item.description ?? '',
    price: prices.length > 0 ? Math.min(...prices) : 0,
    image: item.imageUrls[0] ?? '/favicon.svg',
    hover: item.imageUrls[1] ?? item.imageUrls[0] ?? '/favicon.svg',
    gallery: item.imageUrls,
    tag: getTag(item),
    category: kit?.team.teamType === 'NATIONAL' ? 'National Teams' : 'Club Jerseys',
    isCustom:
      item.variants.length > 0 &&
      item.variants.every((variant) => variant.versionType === 'CUSTOM'),
    isRetro: kit?.designType === 'RETRO',
    kit: kitNames[kit?.kitType ?? ''] ?? '',
    versions: [...new Set(item.variants.map((variant) => variant.versionType))],
    sizes: [...new Set(item.variants.map((variant) => variant.size))],
    stock: item.variants.some((variant) => variant.inStock),
    variants: item.variants.map((variant) => ({
      id: variant.id,
      version: variant.versionType,
      size: variant.size,
      price: variant.price,
      inStock: variant.inStock,
    })),
    releaseYear: kit?.releaseYear ?? 0,
    createdAt: item.createdAt,
  }
}

// Phải bằng SHOP_PAGE_SIZE trong products.service.ts: backend tải sẵn đúng trang này nên trả về rất nhanh
const PAGE_SIZE = 200

// Lấy tất cả sản phẩm đang bán, lần lượt từng trang
export async function getAllProducts(): Promise<Product[]> {
  const products: Product[] = []
  let page = 1
  let total = 0

  do {
    const result = await apiGet<{ items: ApiProduct[]; total: number }>(
      `/products?page=${page}&limit=${PAGE_SIZE}`,
    )
    if (result.items.length === 0) break
    products.push(...result.items.map(toProduct))
    total = result.total
    page += 1
  } while (products.length < total)

  return products
}
