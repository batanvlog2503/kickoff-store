import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { getImages, getVariants } from '../api/products.ts'
import type { Product, ProductImage, Variant } from '../api/products.ts'
import { formatPrice } from '../utils/format.ts'

export function ProductCard({ product }: { product: Product }) {
  const [images, setImages] = useState<ProductImage[]>([])
  const [variants, setVariants] = useState<Variant[]>([])

  // API danh sách chưa trả ảnh và giá, nên mỗi thẻ phải gọi thêm
  useEffect(() => {
    getImages(product.id)
      .then(setImages)
      .catch(() => setImages([]))
    getVariants(product.id)
      .then(setVariants)
      .catch(() => setVariants([]))
  }, [product.id])

  // Ảnh chính, và ảnh thứ hai hiện ra khi rê chuột
  const mainImage = images.find((image) => image.isPrimary) ?? images[0]
  const hoverImage = images.find((image) => image.id !== mainImage?.id)

  // Giá hiển thị là giá thấp nhất trong các biến thể
  const prices = variants.map((variant) => variant.price)
  const soldOut = variants.length > 0 && variants.every((variant) => !variant.inStock)

  const teamName = product.kitDesign?.team?.name
  const seasonName = product.kitDesign?.season?.name

  return (
    <Link to={`/products/${product.slug}`} className="product-card">
      <div className="product-image">
        {soldOut && <span className="tag">HẾT HÀNG</span>}
        {!soldOut && product.isFeatured && <span className="tag">NỔI BẬT</span>}
        {mainImage && <img src={mainImage.mediaAsset.publicUrl} alt={product.name} />}
        {hoverImage && <img className="hover-image" src={hoverImage.mediaAsset.publicUrl} alt="" />}
      </div>

      <h3>{product.name}</h3>
      <p>
        {teamName}
        {seasonName && ` · ${seasonName}`}
      </p>
      {prices.length > 0 && <strong>Từ {formatPrice(Math.min(...prices))}</strong>}
    </Link>
  )
}
