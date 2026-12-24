// Tên các màn hình và đường dẫn của chúng.
// Trang chi tiết không có ở đây vì đường dẫn cần thêm id: /products/1
export type Page = 'home' | 'shop' | 'cart' | 'checkout' | 'login' | 'wishlist' | 'profile' | 'admin' | 'custom'

export const pagePaths: Record<Page, string> = {
  home: '/',
  shop: '/shop',
  cart: '/cart',
  checkout: '/checkout',
  login: '/login',
  wishlist: '/wishlist',
  profile: '/profile',
  admin: '/admin',
  custom: '/custom',
}
