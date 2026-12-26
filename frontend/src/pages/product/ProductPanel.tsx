// Cột bên phải trang chi tiết: chọn phiên bản, size, tên in, số lượng rồi thêm vào giỏ
import { useState } from 'react'
import { Icon } from '../../components/common/Icon.tsx'
import { Spinner } from '../../components/common/Spinner.tsx'
import { QuantityStepper } from '../../components/common/QuantityStepper.tsx'
import { VersionPicker } from '../../components/product/VersionPicker.tsx'
import { useProductChoice } from '../../hooks/useProductChoice.ts'
import type { Product, ProductOptions } from '../../types/product.ts'
import { FREE_DELIVERY_FROM } from '../../utils/cartTotals.ts'
import { formatPrice } from '../../utils/format.ts'
import { CustomPrintFields } from './CustomPrintFields.tsx'
import { ProductAccordions } from './ProductAccordions.tsx'
import { SizePicker } from './SizePicker.tsx'

export function ProductPanel({
  product,
  addToBag,
  wished,
  toggleWish,
  openSizeGuide,
}: {
  product: Product
  addToBag: (options: ProductOptions, quantity: number) => Promise<boolean>
  wished: boolean
  toggleWish: () => void
  openSizeGuide: () => void
}) {
  // Các lựa chọn của khách
  const { version, size, variant, availableSizes, changeVersion, setSize } = useProductChoice(product)
  const canBuy = variant?.inStock === true
  const [customName, setCustomName] = useState('')
  const [customNumber, setCustomNumber] = useState('')
  const [quantity, setQuantity] = useState(1)

  const [adding, setAdding] = useState(false) // đang chờ backend thêm vào giỏ
  // true trong 1,8 giây sau khi thêm vào giỏ, để đổi chữ trên nút
  const [added, setAdded] = useState(false)

  async function handleAddToBag() {
    if (!variant) return

    // Bước 1: gom các lựa chọn lại, bỏ khoảng trắng thừa ở tên
    const options = { variantId: variant.id, customName: customName.trim(), customNumber }

    // Bước 2: thêm vào giỏ, không được thì dừng (App đã hiện thông báo lỗi)
    setAdding(true)
    const success = await addToBag(options, quantity)
    setAdding(false)
    if (!success) return

    // Bước 3: báo đã thêm, rồi trả nút về như cũ
    setAdded(true)
    setTimeout(() => setAdded(false), 1800)
  }

  // Chữ trên nút mua
  let buttonText = 'ADD TO BAG'
  if (!canBuy) {
    buttonText = 'OUT OF STOCK'
  } else if (adding) {
    buttonText = 'ADDING...'
  } else if (added) {
    buttonText = 'ADDED TO BAG'
  }

  return (
    <aside className="product-panel">
      <span className="kicker red">{product.tag || 'KICKOFF EDIT'}</span>
      <h1>{product.name}</h1>
      <p className="meta">
        {product.club} · {product.season}
      </p>
      <h2>{formatPrice(variant?.price ?? product.price)}</h2>
      <div className={`stock-line ${canBuy ? '' : 'out'}`}>
        <i /> {canBuy ? 'IN STOCK — READY TO SHIP' : 'CURRENTLY OUT OF STOCK'}
      </div>
      <p className="tax">Taxes included. Free delivery over {formatPrice(FREE_DELIVERY_FROM)}.</p>

      <VersionPicker
        title="SELECT VERSION"
        versions={product.versions}
        value={version}
        onChange={changeVersion}
      />
      <SizePicker
        availableSizes={availableSizes}
        value={size}
        onChange={setSize}
        openSizeGuide={openSizeGuide}
      />
      <CustomPrintFields
        name={customName}
        number={customNumber}
        onNameChange={setCustomName}
        onNumberChange={setCustomNumber}
      />

      <div className="detail-quantity">
        <b>QUANTITY</b>
        <QuantityStepper
          value={quantity}
          onDecrease={() => setQuantity(Math.max(1, quantity - 1))}
          onIncrease={() => setQuantity(Math.min(10, quantity + 1))}
        />
      </div>

      <div className="add-row">
        <button
          className="btn red-btn"
          disabled={!canBuy || adding}
          onClick={() => void handleAddToBag()}
        >
          {buttonText} {adding ? <Spinner /> : <Icon name={added ? 'check' : 'bag'} />}
        </button>
        <button
          className={`save-btn ${wished ? 'active' : ''}`}
          aria-label="Add to wishlist"
          onClick={toggleWish}
        >
          <Icon name="heart" />
        </button>
      </div>

      <ProductAccordions product={product} />
    </aside>
  )
}
