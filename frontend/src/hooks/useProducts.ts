// Tải tất cả sản phẩm một lần khi mở web, các trang dùng chung.
// Hợp với vài trăm sản phẩm. Nhiều hơn thì nên để backend lọc và chia trang.
import { useCallback, useEffect, useState } from 'react'
import { getError } from '../api/errors.ts'
import { getAllProducts } from '../api/products.ts'
import type { Product } from '../types/product.ts'

export function useProducts() {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try {
      setProducts(await getAllProducts())
      setError('')
    } catch (failure) {
      setError(getError(failure).message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  return { products, loading, error, reload: load }
}
