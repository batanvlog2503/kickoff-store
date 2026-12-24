import type { Design } from './design.ts'

export type Version = 'FAN' | 'PLAYER' | 'RETRO' | 'CUSTOM'

// Một lựa chọn cụ thể: áo này, phiên bản này, size này. Giá và tồn kho nằm ở đây
export type Variant = {
  id: string
  version: Version
  size: string
  price: number
  inStock: boolean
}

// Sản phẩm để hiển thị. Được đổi từ dữ liệu API trong api/products.ts
export type Product = {
  id: string // backend dùng bigint nên id là chuỗi
  name: string
  club: string
  season: string
  description: string
  price: number // giá thấp nhất trong các lựa chọn
  image: string // mặt trước
  hover: string // mặt sau
  gallery: string[]
  tag: string // '' là không có nhãn
  category: 'Club Jerseys' | 'National Teams'
  isRetro: boolean
  isCustom: boolean // áo nền của trang tự thiết kế, không bày ở cửa hàng
  kit: string
  versions: Version[]
  sizes: string[]
  stock: boolean // còn ít nhất một lựa chọn
  variants: Variant[]
  releaseYear: number
  createdAt: string
}

// Lựa chọn của khách khi mua một chiếc áo
export type ProductOptions = {
  variantId: string
  customName: string // tên in, '' là không in
  customNumber: string // số in, '' là không in
  customDesignId?: string // chỉ có với áo tự thiết kế
}

// Một dòng trong giỏ, đúng như backend trả về
export type CartItem = {
  id: string
  quantity: number
  customName: string | null
  customNumber: string | null
  unitPrice: number
  lineTotal: number
  availableStock: number
  issue: string | null // khác null là dòng này không mua được
  variant: { id: string; versionType: Version; size: string }
  product: { id: string; name: string }
  design: Design | null // khác null là áo tự thiết kế
  image: { publicUrl: string } | null
}
