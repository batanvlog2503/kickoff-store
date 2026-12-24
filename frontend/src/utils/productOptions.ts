// Các hàm nhỏ liên quan tới lựa chọn của khách khi mua áo
import type { Product, Variant, Version } from '../types/product.ts'

export function findVariant(product: Product, version: Version, size: string): Variant | undefined {
  return product.variants.find((variant) => variant.version === version && variant.size === size)
}

// Lựa chọn sẵn khi mở áo: ưu tiên size M còn hàng, rồi tới lựa chọn còn hàng đầu tiên
export function getDefaultVariant(product: Product): Variant | undefined {
  const available = product.variants.filter((variant) => variant.inStock)
  return available.find((variant) => variant.size === 'M') ?? available[0] ?? product.variants[0]
}

// Các size còn hàng của một phiên bản
export function getAvailableSizes(product: Product, version: Version) {
  return product.variants
    .filter((variant) => variant.version === version && variant.inStock)
    .map((variant) => variant.size)
}
