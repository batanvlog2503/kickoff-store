// 4 sản phẩm nổi bật (backend xếp sản phẩm nổi bật lên đầu)
import { Icon } from '../../components/common/Icon.tsx'
import { ProductCard } from '../../components/product/ProductCard.tsx'
import type { Page } from '../../types/navigation.ts'
import type { Product } from '../../types/product.ts'

export function TrendingSection({
  go,
  products,
  openProduct,
  wishlist,
  toggleWish,
}: {
  go: (p: Page) => void
  products: Product[]
  openProduct: (p: Product) => void
  wishlist: string[]
  toggleWish: (id: string) => void
}) {
  return (
    <section className="section trending">
      <div className="section-head">
        <div>
          <span className="kicker red">MOST WANTED</span>
          <h2>TRENDING NOW</h2>
        </div>
        <button onClick={() => go("shop")}>
          SHOP ALL <Icon name="arrow" />
        </button>
      </div>
      <div className="product-grid">
        {products.slice(0, 4).map((p) => (
          <ProductCard
            key={p.id}
            product={p}
            onOpen={() => openProduct(p)}
            onWish={() => toggleWish(p.id)}
            wished={wishlist.includes(p.id)}
          />
        ))}
      </div>
    </section>
  )
}
