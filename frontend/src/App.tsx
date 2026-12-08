// Khung của app: giữ trang đang xem và chọn màn hình để hiển thị
import { useEffect, useState } from 'react'
import { Footer } from './components/layout/Footer.tsx'
import { Header } from './components/layout/Header.tsx'
import { QuickView } from './components/product/QuickView.tsx'
import { useCart } from './hooks/useCart.ts'
import { useWishlist } from './hooks/useWishlist.ts'
import { products } from './mocks/products.ts'
import { ProfilePage } from './pages/account/ProfilePage.tsx'
import { WishlistPage } from './pages/account/WishlistPage.tsx'
import { DashboardPage } from './pages/admin/DashboardPage.tsx'
import { LoginPage } from './pages/auth/LoginPage.tsx'
import { CartPage } from './pages/cart/CartPage.tsx'
import { CheckoutPage } from './pages/checkout/CheckoutPage.tsx'
import { HomePage } from './pages/home/HomePage.tsx'
import { ProductDetailPage } from './pages/product/ProductDetailPage.tsx'
import { ShopPage } from './pages/shop/ShopPage.tsx'
import type { Page } from './types/navigation.ts'
import type { Product } from './types/product.ts'

export default function App() {
  const [page, setPage] = useState<Page>("home");
  const [selected, setSelected] = useState(products[0]);
  const [quickProduct, setQuickProduct] = useState<Product | null>(null);
  const wishlist = useWishlist();
  const cart = useCart();
  const go = (p: Page) => {
    setPage(p);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const openProduct = (p: Product) => {
    setSelected(p);
    go("product");
  };
  useEffect(() => {
    document.documentElement.style.scrollBehavior = "smooth";
  }, []);

  return (
    <div className="app">
      {page !== "admin" && (
        <Header page={page} go={go} bagCount={cart.count} wishCount={wishlist.ids.length} />
      )}
      {page === "home" && (
        <HomePage
          go={go}
          openProduct={openProduct}
          wishlist={wishlist.ids}
          toggleWish={wishlist.toggle}
          quickView={setQuickProduct}
          addToBag={cart.add}
        />
      )}
      {page === "shop" && (
        <ShopPage
          openProduct={openProduct}
          wishlist={wishlist.ids}
          toggleWish={wishlist.toggle}
          quickView={setQuickProduct}
          addToBag={cart.add}
        />
      )}
      {page === "product" && (
        <ProductDetailPage
          product={selected}
          addToBag={cart.add}
          wished={wishlist.ids.includes(selected.id)}
          toggleWish={() => wishlist.toggle(selected.id)}
        />
      )}
      {page === "cart" && (
        <CartPage
          items={cart.items}
          go={go}
          remove={cart.remove}
          updateQty={cart.updateQty}
        />
      )}
      {page === "checkout" && <CheckoutPage go={go} />}
      {page === "login" && <LoginPage go={go} />}
      {page === "wishlist" && (
        <WishlistPage ids={wishlist.ids} open={openProduct} toggle={wishlist.toggle} go={go} />
      )}
      {page === "profile" && <ProfilePage go={go} />}
      {page === "admin" && <DashboardPage />}
      {page !== "admin" && !["checkout"].includes(page) && <Footer go={go} />}
      {page !== "admin" && (
        <button className="admin-peek" onClick={() => go("admin")}>
          ADMIN
        </button>
      )}
      {quickProduct && (
        <QuickView
          product={quickProduct}
          close={() => setQuickProduct(null)}
          addToBag={cart.add}
          fullDetails={() => {
            const product = quickProduct;
            setQuickProduct(null);
            openProduct(product);
          }}
        />
      )}
    </div>
  );
}
