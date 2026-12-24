// Các lựa chọn của bộ lọc và sắp xếp
import type { Product } from '../../types/product.ts'

export const MAX_PRICE = 2_000_000

export type FilterGroup = { key: string; title: string; options: string[] }

// Tên đội lấy từ sản phẩm đang bán, thêm đội mới thì bộ lọc tự có
export function getFilterGroups(products: Product[]): FilterGroup[] {
  const clubs = [...new Set(products.map((product) => product.club))].sort()

  return [
    {
      key: 'category',
      title: 'BY CATEGORY',
      options: ['Club Jerseys', 'National Teams', 'Retro Jerseys', 'Custom Jerseys'],
    },
    { key: 'club', title: 'BY TEAM', options: clubs },
    { key: 'season', title: 'BY SEASON', options: ['2025-2026', '2024-2025', 'Historical Seasons'] },
    { key: 'kit', title: 'JERSEY TYPE', options: ['Home', 'Away', 'Third Kit', 'Goalkeeper'] },
    { key: 'version', title: 'BY VERSION', options: ['FAN', 'PLAYER', 'RETRO'] },
    { key: 'size', title: 'BY SIZE', options: ['S', 'M', 'L', 'XL', 'XXL'] },
    { key: 'availability', title: 'AVAILABILITY', options: ['In Stock', 'Out of Stock'] },
  ]
}

export const sortOptions = [
  'Featured',
  'Newest Arrivals',
  'Price: Low to High',
  'Price: High to Low',
]
