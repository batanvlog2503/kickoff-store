import { apiGet } from './client.ts'

// id là chuỗi vì backend dùng bigint
export type Product = {
  id: string
  name: string
  slug: string
  description: string | null
  isFeatured: boolean
  kitDesign: {
    name: string
    manufacturer: string | null
    team: { name: string } | null
    season: { name: string } | null
    competition: { name: string } | null
  } | null
}

export type ProductPage = {
  items: Product[]
  total: number
  // backend có lúc trả page/limit dạng chuỗi, nên luôn đổi bằng Number()
  page: number | string
  limit: number | string
}

export type Variant = {
  id: string
  sku: string
  versionType: string
  size: string
  color: string
  sleeveType: string
  price: number
  compareAtPrice: number | null
  inStock: boolean
}

export type ProductImage = {
  id: string
  isPrimary: boolean
  mediaAsset: { publicUrl: string }
}

export type ProductSort = 'newest' | 'name'

export function getProducts(
  params: { page: number; limit: number; search: string; sort: ProductSort },
  signal?: AbortSignal,
) {
  const query = new URLSearchParams({
    page: String(params.page),
    limit: String(params.limit),
    sort: params.sort,
  })
  if (params.search) query.set('search', params.search)
  return apiGet<ProductPage>(`/products?${query}`, signal)
}

export function getProductBySlug(slug: string, signal?: AbortSignal) {
  return apiGet<Product>(`/products/slug/${encodeURIComponent(slug)}`, signal)
}

// Giá và tồn kho nằm ở variant, không nằm ở product
export function getVariants(productId: string, signal?: AbortSignal) {
  return apiGet<Variant[]>(`/product-variants/products/${productId}/variants`, signal)
}

export async function getImages(productId: string, signal?: AbortSignal) {
  const data = await apiGet<{ images: ProductImage[] }>(
    `/product-images/products/${productId}/images`,
    signal,
  )
  return data.images
}
