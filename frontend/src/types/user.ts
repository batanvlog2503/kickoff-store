export type User = {
  id: string
  fullName: string
  email: string
  emailVerified: boolean // chưa xác nhận thì chưa đặt hàng được
  phone: string | null
  role: 'CUSTOMER' | 'ADMIN'
  status: string
  createdAt: string
}

export type Address = {
  id: string
  recipientName: string
  phone: string
  province: string
  district: string
  ward: string
  addressLine: string
  isDefault: boolean
}
