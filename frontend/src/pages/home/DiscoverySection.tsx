// Lưới 16 sản phẩm tiếp theo, xem đủ thì sang trang cửa hàng
import { Icon } from '../../components/common/Icon.tsx'
import { ProductCard } from '../../components/product/ProductCard.tsx'
import type { Page } from '../../types/navigation.ts'
import type { Product } from '../../types/product.ts'

export function DiscoverySection({
  go,
  products,
  openProduct,
  wishlist,
  toggleWish,
  quickView,
  addToBag,
}: {
  go: (p: Page) => void
  products: Product[]
  openProduct: (p: Product) => void
  wishlist: string[]
  toggleWish: (id: string) => void
  quickView: (p: Product) => void
  addToBag: (p: Product) => void
}) {
  return (
    <section className="section game-catalog">
      <div className="game-heading">
        <span className="kicker red">THE FULL LINE-UP</span>
        <h2>FIND YOUR GAME.</h2>
        <p>Explore jerseys from clubs, national teams and football legends.</p>
      </div>
      <div className="product-grid discovery-grid">
        {products.slice(4, 20).map((p) => (
          <ProductCard
            key={p.id}
            product={p}
            onOpen={() => openProduct(p)}
            onWish={() => toggleWish(p.id)}
            wished={wishlist.includes(p.id)}
            onQuick={() => quickView(p)}
            onAdd={() => addToBag(p)}
          />
        ))}
      </div>
      <div className="catalog-cta">
        <button className="btn dark" onClick={() => go("shop")}>
          VIEW ALL JERSEYS <Icon name="arrow" />
        </button>
      </div>
    </section>
  )
}
