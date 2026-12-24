// Phiên bản và size khách đang chọn, dùng ở trang chi tiết và hộp xem nhanh
import { useState } from 'react'
import type { Product, Version } from '../types/product.ts'
import { findVariant, getAvailableSizes, getDefaultVariant } from '../utils/productOptions.ts'

export function useProductChoice(product: Product) {
  const defaultVariant = getDefaultVariant(product)
  const [version, setVersion] = useState<Version>(defaultVariant?.version ?? 'FAN')
  const [size, setSize] = useState(defaultVariant?.size ?? '')

  function changeVersion(newVersion: Version) {
    setVersion(newVersion)
    // Size đang chọn đã hết ở phiên bản mới thì chuyển sang size còn hàng
    const sizes = getAvailableSizes(product, newVersion)
    if (!sizes.includes(size)) setSize(sizes[0] ?? '')
  }

  return {
    version,
    size,
    variant: findVariant(product, version, size),
    availableSizes: getAvailableSizes(product, version),
    changeVersion,
    setSize,
  }
}
