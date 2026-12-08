// Logic tìm, lọc, sắp xếp (không dính tới giao diện).
// Khi nối API, phần này chuyển sang cho backend làm.
import type { Product } from '../../types/product.ts'

export function matchesKeyword(product: Product, keyword: string) {
  return `${product.name} ${product.club} ${product.player || ""} ${product.season}`
    .toLowerCase()
    .includes(keyword.toLowerCase())
}

const matchesFilter = (product: Product, key: string, values: string[]) => {
  if (!values.length) return true;
  if (key === "category") return values.includes(product.category);
  if (key === "club")
    return values.some((value) =>
      value === "Other Clubs"
        ? !["Manchester United", "Real Madrid", "Barcelona", "Liverpool", "Arsenal", "PSG"].some(
            (club) => product.club.includes(club),
          )
        : product.club.includes(value),
    );
  if (key === "season")
    return values.some((value) =>
      value === "Historical Seasons"
        ? product.version === "RETRO" || /19|200/.test(product.season)
        : product.season.includes(value),
    );
  if (key === "kit") return values.includes(product.kit);
  if (key === "version") return values.some((value) => value.startsWith(product.version));
  if (key === "size") return values.some((value) => product.sizes.includes(value));
  if (key === "availability")
    return values.some((value) => (value === "In Stock" ? product.stock : !product.stock));
  return true;
};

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

  return products
    .filter(
      (product) =>
        matchesKeyword(product, query) &&
        product.price >= minPrice &&
        product.price <= maxPrice &&
        Object.entries(selected).every(([key, values]) => matchesFilter(product, key, values)),
    )
    .sort((a, b) => {
      if (sort === "Price: Low to High") return a.price - b.price
      if (sort === "Price: High to Low") return b.price - a.price
      if (sort === "Newest Arrivals") return Number(b.newest) - Number(a.newest)
      if (sort === "Best Selling") return b.sold - a.sold
      return Number(Boolean(b.tag)) - Number(Boolean(a.tag))
    })
}
