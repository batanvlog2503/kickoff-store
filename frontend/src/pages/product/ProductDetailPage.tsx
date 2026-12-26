// Trang chi tiết sản phẩm: lấy id trên URL (/products/1) rồi tìm áo tương ứng
import { Navigate, useNavigate, useParams } from 'react-router'
import { EmptyState } from '../../components/common/EmptyState.tsx'
import type { Product, ProductOptions } from '../../types/product.ts'
import { ProductGallery } from './ProductGallery.tsx'
import { ProductPanel } from './ProductPanel.tsx'
import { ProductReviews } from './ProductReviews.tsx'
import { RelatedProducts } from './RelatedProducts.tsx'

export function ProductDetailPage({
  products,
  addToBag,
  wishlist,
  toggleWish,
  openSizeGuide,
}: {
  products: Product[]
  addToBag: (options: ProductOptions, quantity: number) => Promise<boolean>
  wishlist: string[]
  toggleWish: (id: string) => void
  openSizeGuide: () => void
}) {
  const navigate = useNavigate()
  const { id } = useParams()
  const product = products.find((item) => item.id === id)

  if (!product) {
    return (
      <EmptyState
        title="JERSEY NOT FOUND"
        text="This jersey is no longer in our store."
        action="SHOP JERSEYS"
        go={() => navigate('/shop')}
      />
    )
  }

  // Áo này phải thiết kế trước khi mua
  if (product.isCustom) return <Navigate to="/custom" replace />

  return (
    <main className="detail-page">
      <div className="breadcrumbs">
        HOME / {product.club.toUpperCase()} / <b>{product.name.toUpperCase()}</b>
      </div>
      <div className="detail-layout">
        <ProductGallery product={product} />
        {/* key đổi theo áo để các lựa chọn cũ được xóa khi chuyển sang áo khác */}
        <ProductPanel
          key={product.id}
          product={product}
          addToBag={addToBag}
          wished={wishlist.includes(product.id)}
          toggleWish={() => toggleWish(product.id)}
          openSizeGuide={openSizeGuide}
        />
      </div>
      <RelatedProducts
        product={product}
        products={products}
        wishlist={wishlist}
        toggleWish={toggleWish}
      />
      <ProductReviews productId={product.id} />
    </main>
  )
}
