// Danh sách yêu thích
import type { Page } from '../../types/navigation.ts'
import type { Product } from '../../types/product.ts'
import { ProductCard } from '../../components/product/ProductCard.tsx'
import { EmptyState } from '../../components/common/EmptyState.tsx'
import { products } from '../../mocks/products.ts'

export function WishlistPage({
  ids,
  open,
  toggle,
  go,
}: {
  ids: number[];
  open: (p: Product) => void;
  toggle: (id: number) => void;
  go: (p: Page) => void;
}) {
  const list = products.filter((p) => ids.includes(p.id));
  if (!list.length)
    return (
      <EmptyState
        title="SAVE YOUR FAVOURITES"
        text="Tap the heart on any jersey and find it here later."
        action="DISCOVER JERSEYS"
        go={() => go("shop")}
      />
    );
  return (
    <main className="simple-page">
      <div className="cart-title">
        <span>YOUR SHORTLIST</span>
        <h1>
          WISHLIST <sup>{list.length}</sup>
        </h1>
      </div>
      <div className="product-grid shop-grid">
        {list.map((p) => (
          <ProductCard
            key={p.id}
            product={p}
            onOpen={() => open(p)}
            onWish={() => toggle(p.id)}
            wished
          />
        ))}
      </div>
    </main>
  );
}
