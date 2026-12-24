// Logic tìm, lọc, sắp xếp (không dính tới giao diện)
import type { Product, Version } from '../../types/product.ts'

export function matchesKeyword(product: Product, keyword: string) {
  return `${product.name} ${product.club} ${product.season}`
    .toLowerCase()
    .includes(keyword.trim().toLowerCase())
}

// Áo có khớp MỘT giá trị của một nhóm lọc không
function matchesValue(product: Product, key: string, value: string) {
  switch (key) {
    case 'category':
      if (value === 'Retro Jerseys') return product.isRetro
      // Áo nào cũng in được tên và số ở trang chi tiết
      if (value === 'Custom Jerseys') return true
      return product.category === value
    case 'club':
      return product.club === value
    case 'season':
      return value === 'Historical Seasons' ? product.isRetro : product.season === value
    case 'kit':
      return product.kit === value
    case 'version':
      return product.versions.includes(value as Version)
    case 'size':
      return product.variants.some((variant) => variant.size === value && variant.inStock)
    case 'availability':
      return product.stock === (value === 'In Stock')
    default:
      return true
  }
}

export function filterProducts(
  products: Product[],
  options: {
    query: string
    minPrice: number
    maxPrice: number
    selected: Record<string, string[]>
    sort: string
  },
) {
  const { query, minPrice, maxPrice, selected, sort } = options

  const results = products.filter((product) => {
    if (!matchesKeyword(product, query)) return false
    if (product.price < minPrice || product.price > maxPrice) return false

    // Trong một nhóm: khớp một giá trị là đủ. Giữa các nhóm: phải khớp tất cả
    return Object.entries(selected).every(
      ([key, values]) =>
        values.length === 0 || values.some((value) => matchesValue(product, key, value)),
    )
  })

  if (sort === 'Price: Low to High') return results.sort((a, b) => a.price - b.price)
  if (sort === 'Price: High to Low') return results.sort((a, b) => b.price - a.price)
  if (sort === 'Newest Arrivals') return results.sort((a, b) => b.releaseYear - a.releaseYear)
  return results // Featured: giữ thứ tự của backend
}
