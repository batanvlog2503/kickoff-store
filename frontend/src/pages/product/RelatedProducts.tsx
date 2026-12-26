// Các áo khác cùng đội, ở cuối trang chi tiết
import { useNavigate } from 'react-router'
import { ProductCard } from '../../components/product/ProductCard.tsx'
import type { Product } from '../../types/product.ts'

export function RelatedProducts({
  product,
  products,
  wishlist,
  toggleWish,
}: {
  product: Product
  products: Product[]
  wishlist: string[]
  toggleWish: (id: string) => void
}) {
  const navigate = useNavigate()

  // Cùng đội, bỏ áo đang xem, lấy tối đa 4 áo
  const related = products
    .filter((item) => item.club === product.club && item.id !== product.id && !item.isCustom)
    .slice(0, 4)

  if (related.length === 0) return null

  return (
    <section className="related">
      <h2>MORE FROM {product.club.toUpperCase()}</h2>
      <div className="product-grid">
        {related.map((item) => (
          <ProductCard
            key={item.id}
            product={item}
            onOpen={() => navigate(`/products/${item.id}`)}
            wished={wishlist.includes(item.id)}
            onWish={() => toggleWish(item.id)}
          />
        ))}
      </div>
    </section>
  )
}
