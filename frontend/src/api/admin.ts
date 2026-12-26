// API chỉ dành cho admin
import type { Order, OrderStatus } from '../types/order.ts'
import type { Version } from '../types/product.ts'
import type { User } from '../types/user.ts'
import { apiDelete, apiGet, apiPatch, apiPost } from './client.ts'
import type { OrderList } from './orders.ts'

export type Dashboard = {
  totalRevenue: number
  orderCount: number
  averageOrder: number
  lowStockCount: number
  last14Days: { date: string; revenue: number }[]
  topProducts: { name: string; sold: number; revenue: number }[]
}
export const getDashboard = () => apiGet<Dashboard>('/dashboard')

// ===== Đơn hàng =====
export function getOrders(keyword: string, status: string, page: number) {
  const params = new URLSearchParams({ keyword, page: String(page), limit: '20' })
  if (status) params.set('status', status) // '' là lấy tất cả nên không gửi
  return apiGet<OrderList>(`/orders/admin?${params}`)
}
export const getOrderDetail = (id: string) => apiGet<Order>(`/orders/admin/${id}`)
export const updateOrderStatus = (id: string, status: OrderStatus) =>
  apiPatch<Order>(`/orders/admin/${id}/status`, { status })
export const markOrderPaid = (id: string) =>
  apiPatch<Order>(`/orders/admin/${id}/payment-status`, { paymentStatus: 'PAID' })

// ===== Khách hàng, giao dịch =====
export const getUsers = () => apiGet<User[]>('/users/all')

export type Transaction = {
  id: string
  amount: number
  content: string
  status: 'MATCHED' | 'IGNORED' | 'REVIEW_REQUIRED'
  note: string
  createdAt: string
}
export const getTransactions = () => apiGet<Transaction[]>('/payments/admin/transactions')

// ===== Sản phẩm =====
export type ProductStatus = 'ACTIVE' | 'INACTIVE' | 'ARCHIVED'
export type AdminProduct = {
  id: string
  name: string
  slug: string
  status: ProductStatus
  imageUrls: string[]
  kitDesign: { name: string } | null
}
export function getAdminProducts(search: string, status: string, page: number) {
  const params = new URLSearchParams({ search, page: String(page), limit: '20' })
  if (status) params.set('status', status)
  return apiGet<{ items: AdminProduct[]; total: number }>(`/products/admin?${params}`)
}
export const createProduct = (product: { name: string; slug: string; kitDesignId?: string }) =>
  apiPost<AdminProduct>('/products', { ...product, status: 'INACTIVE' })
export const updateProductStatus = (id: string, status: ProductStatus) =>
  apiPatch<AdminProduct>(`/products/${id}`, { status })

export type AdminVariant = {
  id: string
  sku: string
  versionType: Version
  size: string
  price: number
  stockQuantity: number
}
export type NewVariant = Omit<AdminVariant, 'id'>
export const getAdminVariants = (productId: string) =>
  apiGet<AdminVariant[]>(`/product-variants/admin/products/${productId}/variants`)
export const createVariant = (productId: string, variant: NewVariant) =>
  apiPost<AdminVariant>(`/product-variants/products/${productId}/variants`, variant)
export const updateVariantPrice = (id: string, price: number) =>
  apiPatch<AdminVariant>(`/product-variants/${id}`, { price })
// delta: số lượng thêm vào (dương) hoặc bớt đi (âm)
export const adjustStock = (id: string, delta: number) =>
  apiPatch<AdminVariant>(`/product-variants/${id}/stock`, { delta })

export type KitOption = { id: string; name: string }
export async function getKitOptions(search: string) {
  const result = await apiGet<{ items: KitOption[] }>(
    `/kit-designs/admin?${new URLSearchParams({ search, limit: '20' })}`,
  )
  return result.items
}

// Gắn ảnh cho sản phẩm gồm hai bước: tải file lên, rồi nối file đó với sản phẩm
export async function uploadProductImage(productId: string, file: File, isPrimary: boolean) {
  const form = new FormData()
  form.append('images', file)
  const [asset] = await apiPost<{ id: string }[]>('/media-assets/products', form)
  await apiPost(`/product-images/products/${productId}/images`, { mediaAssetId: asset.id, isPrimary })
}

export type AdminImage = { id: string; isPrimary: boolean; mediaAsset: { publicUrl: string } }
export async function getAdminImages(productId: string) {
  const result = await apiGet<{ images: AdminImage[] }>(
    `/product-images/admin/products/${productId}/images`,
  )
  return result.images
}
export const makePrimaryImage = (id: string) =>
  apiPatch<AdminImage>(`/product-images/${id}`, { isPrimary: true })
export const deleteProductImage = (id: string) => apiDelete<void>(`/product-images/${id}`)
