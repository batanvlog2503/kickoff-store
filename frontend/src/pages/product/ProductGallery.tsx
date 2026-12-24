// Ảnh bên trái trang chi tiết: hiện tất cả ảnh của sản phẩm
import type { Product } from '../../types/product.ts'

const labels = ['FRONT', 'BACK']

export function ProductGallery({ product }: { product: Product }) {
  return (
    <div className="gallery">
      {product.gallery.map((image, index) => {
        const label = labels[index] ?? 'DETAIL'

        return (
          <div key={image}>
            <img src={image} alt={`${product.name} ${label}`} />
            <span>{label}</span>
          </div>
        )
      })}
    </div>
  )
}
