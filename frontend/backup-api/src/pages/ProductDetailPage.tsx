import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { getImages, getProductBySlug, getVariants } from '../api/products.ts'
import type { Product, ProductImage, Variant } from '../api/products.ts'
import { formatPrice } from '../utils/format.ts'

const VERSION_NAMES: Record<string, string> = { FAN: 'BẢN FAN', PLAYER: 'CẦU THỦ', RETRO: 'RETRO', CUSTOM: 'CUSTOM' }
const SLEEVE_NAMES: Record<string, string> = { SHORT: 'Tay ngắn', LONG: 'Tay dài' }

export function ProductDetailPage() {
  const { slug = '' } = useParams()
  // key: chuyển sang sản phẩm khác thì state được làm mới từ đầu
  return <ProductDetail key={slug} slug={slug} />
}

function ProductDetail({ slug }: { slug: string }) {
  const [product, setProduct] = useState<Product | null>(null)
  const [images, setImages] = useState<ProductImage[]>([])
  const [variants, setVariants] = useState<Variant[]>([])
  const [selectedId, setSelectedId] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadData() {
      try {
        // Bước 1: lấy sản phẩm theo slug để biết id
        const productData = await getProductBySlug(slug)
        // Bước 2: có id rồi mới lấy được ảnh và biến thể
        const imageData = await getImages(productData.id)
        const variantData = await getVariants(productData.id)

        setProduct(productData)
        setImages(imageData)
        setVariants(variantData)

        // Bước 3: chọn sẵn biến thể đầu tiên còn hàng
        const firstInStock = variantData.find((variant) => variant.inStock)
        setSelectedId((firstInStock ?? variantData[0])?.id ?? '')
      } catch (err) {
        setError((err as Error).message)
      }
    }
    loadData()
  }, [slug])

  if (error) return <p className="page-message">{error}</p>
  if (!product) return <p className="page-message">Đang tải...</p>

  // Biến thể đang chọn quyết định giá, tồn kho, phiên bản và size
  const selected = variants.find((variant) => variant.id === selectedId)
  const versions = [...new Set(variants.map((variant) => variant.versionType))]
  const sameVersion = variants.filter((variant) => variant.versionType === selected?.versionType)
  const kit = product.kitDesign

  function chooseVersion(version: string) {
    const options = variants.filter((variant) => variant.versionType === version)
    const firstInStock = options.find((variant) => variant.inStock)
    setSelectedId((firstInStock ?? options[0]).id)
  }

  // Tay áo và màu của một biến thể. color = '' nghĩa là không phân màu
  function describe(variant: Variant) {
    return [SLEEVE_NAMES[variant.sleeveType], variant.color].filter(Boolean).join(' · ')
  }

  return (
    <main>
      <div className="breadcrumbs">
        <Link to="/">TẤT CẢ ÁO ĐẤU</Link> / <b>{product.name.toUpperCase()}</b>
      </div>

      <div className="row g-0">
        {/* Cột trái: lưới ảnh 2 cột */}
        <div className="col-lg-8">
          <div className="gallery">
            {images.map((image, index) => (
              <img key={image.id} src={image.mediaAsset.publicUrl} alt={`${product.name} - ảnh ${index + 1}`} />
            ))}
          </div>
          {images.length === 0 && <p className="page-message">Chưa có ảnh.</p>}
        </div>

        {/* Cột phải: thông tin, đứng yên khi cuộn */}
        <div className="col-lg-4">
          <div className="product-panel">
            <span className="kicker">{kit?.team?.name ?? 'KICKOFF STORE'}</span>
            <h1>{product.name}</h1>
            <p className="meta">
              {kit?.season?.name}
              {kit?.competition && ` · ${kit.competition.name}`}
            </p>

            {variants.length === 0 && <p className="meta">Sản phẩm chưa có phiên bản để bán.</p>}

            {selected && (
              <>
                <h2>
                  {formatPrice(selected.price)}
                  {selected.compareAtPrice !== null && selected.compareAtPrice > selected.price && (
                    <del>{formatPrice(selected.compareAtPrice)}</del>
                  )}
                </h2>
                <p className={selected.inStock ? 'stock-line' : 'stock-line out'}>
                  ● {selected.inStock ? 'CÒN HÀNG' : 'HẾT HÀNG'}
                </p>

                <div className="choice-title">CHỌN PHIÊN BẢN</div>
                <div className="btn-group w-100">
                  {versions.map((version) => (
                    <button
                      key={version}
                      className={version === selected.versionType ? 'btn btn-dark' : 'btn btn-outline-dark'}
                      onClick={() => chooseVersion(version)}
                    >
                      {VERSION_NAMES[version] ?? version}
                    </button>
                  ))}
                </div>

                <div className="choice-title">CHỌN SIZE</div>
                <div className="d-flex flex-wrap gap-2">
                  {sameVersion.map((variant) => (
                    <button
                      key={variant.id}
                      className={variant.id === selected.id ? 'btn btn-dark size-btn' : 'btn btn-outline-dark size-btn'}
                      title={describe(variant)}
                      onClick={() => setSelectedId(variant.id)}
                    >
                      {variant.inStock ? variant.size : <del>{variant.size}</del>}
                    </button>
                  ))}
                </div>
                <p className="meta mt-3">
                  {describe(selected)} · SKU {selected.sku}
                </p>
              </>
            )}

            {product.description && <p className="description">{product.description}</p>}

            {kit && (
              <dl className="row kit-info">
                <dt className="col-4">Mẫu áo</dt>
                <dd className="col-8">{kit.name}</dd>
                {kit.manufacturer && (
                  <>
                    <dt className="col-4">Hãng</dt>
                    <dd className="col-8">{kit.manufacturer}</dd>
                  </>
                )}
              </dl>
            )}
          </div>
        </div>
      </div>
    </main>
  )
}
