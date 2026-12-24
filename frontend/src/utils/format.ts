const currency = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' })

export const formatPrice = (value: number) => currency.format(value)

export const formatDate = (value: string) => new Date(value).toLocaleDateString('vi-VN')
