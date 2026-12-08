// Giỏ hàng. Khi nối API chỉ cần sửa file này
import { useState } from 'react'
import type { CartItem, Product } from '../types/product.ts'

export function useCart() {
  const [items, setItems] = useState<CartItem[]>([])
  const count = items.reduce((total, item) => total + item.qty, 0)

  // Đã có trong giỏ thì tăng số lượng, chưa có thì thêm mới
  function add(product: Product) {
    setItems((current) => {
      const existed = current.some((item) => item.product.id === product.id)
      if (!existed) return [...current, { product, qty: 1 }]
      return current.map((item) => (item.product.id === product.id ? { ...item, qty: item.qty + 1 } : item))
    })
  }

  // change là +1 hoặc -1, số lượng không xuống dưới 1
  function updateQty(productId: number, change: number) {
    setItems((current) =>
      current.map((item) =>
        item.product.id === productId ? { ...item, qty: Math.max(1, item.qty + change) } : item,
      ),
    )
  }

  function remove(productId: number) {
    setItems((current) => current.filter((item) => item.product.id !== productId))
  }

  return { items, count, add, updateQty, remove }
}
