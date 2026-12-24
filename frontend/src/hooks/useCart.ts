// Giỏ hàng lưu ở backend, nên đăng nhập máy khác vẫn thấy
import { useEffect, useState } from 'react'
import * as cartApi from '../api/cart.ts'
import type { Cart } from '../api/cart.ts'
import type { ProductOptions } from '../types/product.ts'

const emptyCart: Cart = { items: [], totalQuantity: 0, subtotal: 0, hasIssues: false }

// userId là '' khi chưa đăng nhập
export function useCart(userId: string) {
  const [cart, setCart] = useState<Cart>(emptyCart)
  // Giỏ đang giữ là của ai. Khác userId nghĩa là chưa tải xong giỏ của người này
  const [ownerId, setOwnerId] = useState('')

  useEffect(() => {
    if (!userId) return

    // cancelled: người dùng đổi tài khoản trong lúc đang tải thì bỏ kết quả cũ
    let cancelled = false
    cartApi
      .getCart()
      .then((result) => {
        if (cancelled) return
        setCart(result)
        setOwnerId(userId)
      })
      .catch(() => {
        if (!cancelled) setOwnerId(userId)
      })
    return () => {
      cancelled = true
    }
  }, [userId])

  // Mỗi thao tác đều nhận lại giỏ mới nhất từ backend, không tự tính ở đây
  async function add(options: ProductOptions, quantity: number) {
    setCart(await cartApi.addCartItem(options, quantity))
  }
  async function updateQty(itemId: string, quantity: number) {
    setCart(await cartApi.updateCartItem(itemId, quantity))
  }
  async function remove(itemId: string) {
    setCart(await cartApi.removeCartItem(itemId))
  }
  async function reload() {
    setCart(await cartApi.getCart())
  }

  const isLoaded = userId !== '' && ownerId === userId
  return { cart: isLoaded ? cart : emptyCart, isLoaded, add, updateQty, remove, reload }
}
