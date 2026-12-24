import { ProductCard } from '../../../components/product/ProductCard.tsx'
import type { Product } from '../../../types/product.ts'

export function SavedItemsTab({
  products,
  wishlist,
  openProduct,
  toggleWish,
}: {
  products: Product[]
  wishlist: string[]
  openProduct: (product: Product) => void
  toggleWish: (id: string) => void
}) {
  const savedProducts = products.filter((product) => wishlist.includes(product.id))

  return (
    <>
      <h1>SAVED ITEMS</h1>
      {savedProducts.length === 0 && (
        <p className="tab-note">Tap the heart on any jersey and find it here later.</p>
      )}
      <div className="product-grid saved-grid">
        {savedProducts.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            onOpen={() => openProduct(product)}
            onWish={() => toggleWish(product.id)}
            wished
          />
        ))}
      </div>
    </>
  )
}
