import type { CartItem, ProductOptions } from '../types/product.ts'
import { apiDelete, apiGet, apiPatch, apiPost } from './client.ts'

export type Cart = {
  items: CartItem[]
  totalQuantity: number
  subtotal: number
  hasIssues: boolean
}

// Hàm nào cũng trả về giỏ hàng mới nhất
export const getCart = () => apiGet<Cart>('/carts/me')

export function addCartItem(options: ProductOptions, quantity: number) {
  return apiPost<Cart>('/carts/me/items', {
    productVariantId: options.variantId,
    quantity,
    // Để trống thì không gửi, vì backend chỉ nhận số in gồm 1-3 chữ số
    customName: options.customName || undefined,
    customNumber: options.customNumber || undefined,
    customDesignId: options.customDesignId,
  })
}

export const updateCartItem = (itemId: string, quantity: number) =>
  apiPatch<Cart>(`/carts/me/items/${itemId}`, { quantity })

export const removeCartItem = (itemId: string) => apiDelete<Cart>(`/carts/me/items/${itemId}`)
