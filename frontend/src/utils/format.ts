const currency = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' })

export const formatPrice = (value: number) => currency.format(value)

export const formatDate = (value: string) => new Date(value).toLocaleDateString('vi-VN')

// Ví dụ: 14:30 28/12/2026
export const formatDateTime = (value: string) =>
  new Date(value).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })
