// Địa chỉ, yêu thích và đánh giá
import type { Address } from '../types/user.ts'
import { apiDelete, apiGet, apiPatch, apiPost } from './client.ts'

export type AddressInput = Omit<Address, 'id' | 'isDefault'>

export const getAddresses = () => apiGet<Address[]>('/user-addresses')
export const createAddress = (address: AddressInput) => apiPost<Address>('/user-addresses', address)
export const setDefaultAddress = (id: string) =>
  apiPatch<Address>(`/user-addresses/${id}`, { isDefault: true })
export const deleteAddress = (id: string) => apiDelete<void>(`/user-addresses/${id}`)

export async function getWishlistIds() {
  const result = await apiGet<{ items: { productId: string }[] }>('/wishlists/me?limit=100')
  return result.items.map((item) => item.productId)
}
export const addWish = (productId: string) => apiPost<void>(`/wishlists/me/${productId}`)
export const removeWish = (productId: string) => apiDelete<void>(`/wishlists/me/${productId}`)

export type Review = {
  id: string
  rating: number
  comment: string
  authorName: string
  createdAt: string
}
export type ProductReviews = { average: number; total: number; items: Review[] }

export const getReviews = (productId: string) =>
  apiGet<ProductReviews>(`/reviews/products/${productId}`)
export const createReview = (orderItemId: string, rating: number, comment: string) =>
  apiPost<Review>('/reviews', { orderItemId, rating, comment })
