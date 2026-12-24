// Một dòng sản phẩm trong giỏ
import { Icon } from '../../components/common/Icon.tsx'
import { QuantityStepper } from '../../components/common/QuantityStepper.tsx'
import { JerseyPreview } from '../../components/product/JerseyPreview.tsx'
import type { CartItem } from '../../types/product.ts'
import { formatPrice } from '../../utils/format.ts'

const MAX_QUANTITY = 10 // backend cho tối đa 10 áo mỗi dòng

export function CartItemRow({
  item,
  remove,
  updateQty,
}: {
  item: CartItem
  remove: (itemId: string) => void
  updateQty: (itemId: string, quantity: number) => void
}) {
  const { product, variant, quantity } = item
  const hasPrint = Boolean(item.customName || item.customNumber)

  return (
    <article className="cart-item">
      {item.design ? (
        <JerseyPreview
          look={item.design}
          side="back"
          name={item.design.customName}
          number={item.design.customNumber}
        />
      ) : (
        <img src={item.image?.publicUrl ?? '/favicon.svg'} alt={product.name} />
      )}
      <div className="cart-data">
        <div>
          <span>{variant.versionType}</span>
          <h3>{item.design?.designName ?? product.name}</h3>
          <p>Size: {variant.size}</p>
          {/* Chỉ hiện dòng này khi khách có in tên hoặc số */}
          {hasPrint && (
            <p>
              Print: {item.customName} {item.customNumber}
            </p>
          )}
          {item.issue && (
            <p className="field-error">Not available. Only {item.availableStock} left.</p>
          )}
        </div>
        <strong>{formatPrice(item.unitPrice)}</strong>
        <QuantityStepper
          value={quantity}
          iconSize={16}
          onDecrease={() => quantity > 1 && updateQty(item.id, quantity - 1)}
          onIncrease={() => quantity < MAX_QUANTITY && updateQty(item.id, quantity + 1)}
        />
        <button className="remove" onClick={() => remove(item.id)}>
          <Icon name="trash" size={17} /> REMOVE
        </button>
      </div>
    </article>
  )
}
