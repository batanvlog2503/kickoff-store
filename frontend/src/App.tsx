// Khung của app: giữ dữ liệu dùng chung và chọn trang theo URL
import { useCallback, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router'
import { getError } from './api/errors.ts'
import { Loading } from './components/common/Loading.tsx'
import { LoadingBar } from './components/common/LoadingBar.tsx'
import { PageMessage } from './components/common/PageMessage.tsx'
import { Toast } from './components/common/Toast.tsx'
import { Footer } from './components/layout/Footer.tsx'
import { Header } from './components/layout/Header.tsx'
import { ProductsLoading } from './components/product/ProductsLoading.tsx'
import { QuickView } from './components/product/QuickView.tsx'
import { SizeGuide } from './components/product/SizeGuide.tsx'
import { useAuth } from './hooks/useAuth.ts'
import { useCart } from './hooks/useCart.ts'
import { useProducts } from './hooks/useProducts.ts'
import { useWishlist } from './hooks/useWishlist.ts'
import { ProfilePage } from './pages/account/ProfilePage.tsx'
import { WishlistPage } from './pages/account/WishlistPage.tsx'
import { DashboardPage } from './pages/admin/DashboardPage.tsx'
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage.tsx'
import { LoginPage } from './pages/auth/LoginPage.tsx'
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage.tsx'
import { VerifyEmailPage } from './pages/auth/VerifyEmailPage.tsx'
import { CartPage } from './pages/cart/CartPage.tsx'
import { CheckoutPage } from './pages/checkout/CheckoutPage.tsx'
import { CustomPage } from './pages/custom/CustomPage.tsx'
import { HomePage } from './pages/home/HomePage.tsx'
import { InfoPage } from './pages/info/InfoPage.tsx'
import { OrderPage } from './pages/order/OrderPage.tsx'
import { ProductDetailPage } from './pages/product/ProductDetailPage.tsx'
import { ShopPage } from './pages/shop/ShopPage.tsx'
import { pagePaths } from './types/navigation.ts'
import type { Page } from './types/navigation.ts'
import type { Product, ProductOptions } from './types/product.ts'
import { getDefaultVariant } from './utils/productOptions.ts'

export default function App() {
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  const [quickProduct, setQuickProduct] = useState<Product | null>(null)
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false)
  const [toast, setToast] = useState('')
  const closeToast = useCallback(() => setToast(''), [])

  const { products, loading, error, reload } = useProducts()
  const auth = useAuth()
  const userId = auth.user?.id ?? ''
  const cart = useCart(userId)
  const wishlist = useWishlist(userId)

  // Áo nền của trang tự thiết kế không bày bán chung với các áo khác
  const shopProducts = products.filter((product) => !product.isCustom)
  const customProduct = products.find((product) => product.isCustom)

  const isAdminPage = pathname === pagePaths.admin
  const isCheckout = pathname === pagePaths.checkout

  // Đổi trang thì cuộn lên đầu
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [pathname, search])

  function go(page: Page) {
    navigate(pagePaths[page])
  }

  function openProduct(product: Product) {
    setQuickProduct(null) // đóng hộp xem nhanh nếu đang mở
    navigate(`/products/${product.id}`)
  }

  // Chạy một thao tác cần đăng nhập. Trả về true nếu thành công, lỗi thì hiện thông báo
  async function runForMember(action: () => Promise<void>) {
    if (!auth.user) {
      setQuickProduct(null)
      setToast('Please sign in first.')
      navigate('/login', { state: { from: pathname + search } })
      return false
    }
    try {
      await action()
      return true
    } catch (failure) {
      setToast(getError(failure).message)
      return false
    }
  }

  const addToBag = (options: ProductOptions, quantity: number) =>
    runForMember(() => cart.add(options, quantity))

  // Nút QUICK ADD trên thẻ sản phẩm: thêm 1 áo với lựa chọn mặc định
  async function quickAdd(product: Product) {
    const variant = getDefaultVariant(product)
    if (!variant) return
    const added = await addToBag({ variantId: variant.id, customName: '', customNumber: '' }, 1)
    if (added) setToast(`Added ${product.name} (${variant.version}, ${variant.size}) to your bag.`)
  }

  const toggleWish = (productId: string) => void runForMember(() => wishlist.toggle(productId))

  // Trang cần danh sách sản phẩm: chưa tải xong thì hiện hiệu ứng tải thay cho trang
  function withProducts(page: ReactNode) {
    if (loading) {
      // Trang có nhiều áo thì hiện khung xám, trang khác thì hiện vòng xoay
      const isListPage = pathname === '/shop' || pathname === '/wishlist'
      return isListPage ? <ProductsLoading /> : <Loading text="LOADING JERSEYS..." />
    }
    if (error) return <PageMessage text={error} onRetry={() => void reload()} />
    return page
  }

  // Trang cần đăng nhập: chờ khôi phục phiên xong rồi mới quyết định
  function forMember(page: ReactNode) {
    if (!auth.ready) return <Loading text="LOADING..." />
    if (!auth.user) return <Navigate to="/login" replace state={{ from: pathname }} />
    return page
  }

  function getAdminPage() {
    // Đây chỉ là để giao diện gọn. Việc chặn thật nằm ở RolesGuard của backend
    if (auth.user?.role !== 'ADMIN') return <Navigate to="/" replace />
    return (
      <DashboardPage
        user={auth.user}
        goHome={() => go('home')}
        signOut={() => void auth.signOut()}
        onCatalogChange={reload}
      />
    )
  }

  const productActions = {
    openProduct,
    wishlist: wishlist.ids,
    toggleWish,
    quickView: setQuickProduct,
    addToBag: (product: Product) => void quickAdd(product),
  }

  return (
    <div className="app">
      <LoadingBar />
      {!isAdminPage && (
        <Header bagCount={cart.cart.totalQuantity} wishCount={wishlist.ids.length} />
      )}

      <Routes>
        <Route
          path="/"
          element={withProducts(<HomePage go={go} products={shopProducts} {...productActions} />)}
        />
        <Route
          path="/shop"
          element={withProducts(
            // key đổi theo bộ lọc trên URL để trang nhận bộ lọc mới
            <ShopPage key={search} products={shopProducts} {...productActions} />,
          )}
        />
        <Route
          path="/products/:id"
          element={withProducts(
            <ProductDetailPage
              products={products}
              addToBag={addToBag}
              wishlist={wishlist.ids}
              toggleWish={toggleWish}
              openSizeGuide={() => setSizeGuideOpen(true)}
            />,
          )}
        />
        <Route
          path="/custom"
          element={withProducts(
            customProduct ? (
              <CustomPage
                product={customProduct}
                userId={userId}
                addToBag={addToBag}
                reloadBag={cart.reload}
                runForMember={runForMember}
                openSizeGuide={() => setSizeGuideOpen(true)}
              />
            ) : (
              <PageMessage text="CUSTOM JERSEYS ARE NOT AVAILABLE RIGHT NOW." />
            ),
          )}
        />
        <Route
          path="/cart"
          element={forMember(
            <CartPage
              cart={cart.cart}
              isLoaded={cart.isLoaded}
              go={go}
              remove={(itemId) => void runForMember(() => cart.remove(itemId))}
              updateQty={(itemId, quantity) =>
                void runForMember(() => cart.updateQty(itemId, quantity))
              }
            />,
          )}
        />
        <Route
          path="/checkout"
          element={forMember(
            auth.user && (
              <CheckoutPage
                go={go}
                user={auth.user}
                reloadUser={auth.reloadUser}
                cart={cart.cart}
                isLoaded={cart.isLoaded}
                onOrdered={() => {
                  // Đặt hàng làm giỏ và tồn kho thay đổi nên phải tải lại cả hai
                  cart.reload().catch(() => undefined)
                  void reload()
                }}
              />
            ),
          )}
        />
        <Route path="/orders/:id" element={forMember(<OrderPage />)} />
        <Route path="/login" element={<LoginPage auth={auth} />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage onVerified={auth.reloadUser} />} />
        <Route
          path="/wishlist"
          element={forMember(
            withProducts(
              <WishlistPage
                products={products}
                ids={wishlist.ids}
                open={openProduct}
                toggle={toggleWish}
                go={go}
              />,
            ),
          )}
        />
        <Route
          path="/profile"
          element={forMember(
            auth.user && (
              <ProfilePage
                user={auth.user}
                saveUser={auth.setUser}
                reloadUser={auth.reloadUser}
                signOut={() => void auth.signOut()}
                products={products}
                wishlist={wishlist.ids}
                toggleWish={toggleWish}
                openProduct={openProduct}
              />
            ),
          )}
        />
        <Route path="/admin" element={forMember(getAdminPage())} />
        <Route path="/info/:slug" element={<InfoPage />} />
        {/* URL không khớp trang nào thì về trang chủ */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {!isAdminPage && !isCheckout && <Footer openSizeGuide={() => setSizeGuideOpen(true)} />}
      {!isAdminPage && auth.user?.role === 'ADMIN' && (
        <button className="admin-peek" onClick={() => go('admin')}>
          ADMIN
        </button>
      )}
      {quickProduct && (
        <QuickView
          product={quickProduct}
          close={() => setQuickProduct(null)}
          addToBag={addToBag}
          fullDetails={() => openProduct(quickProduct)}
        />
      )}
      {sizeGuideOpen && <SizeGuide close={() => setSizeGuideOpen(false)} />}
      <Toast message={toast} onClose={closeToast} />
    </div>
  )
}
