// Một dòng sản phẩm trong giỏ
import { Icon } from '../../components/common/Icon.tsx'
import { QuantityStepper } from '../../components/common/QuantityStepper.tsx'
import type { CartItem } from '../../types/product.ts'

export function CartItemRow({
  item: { product, qty },
  remove,
  updateQty,
}: {
  item: CartItem
  remove: (id: number) => void
  updateQty: (id: number, d: number) => void
}) {
  return (
    <article className="cart-item">
      <img src={product.image} alt={product.name} />
      <div className="cart-data">
        <div>
          <span>{product.club}</span>
          <h3>{product.name}</h3>
          <p>Version: Fan · Size: M</p>
        </div>
        <strong>${product.price}</strong>
        <QuantityStepper
          value={qty}
          iconSize={16}
          onDecrease={() => updateQty(product.id, -1)}
          onIncrease={() => updateQty(product.id, 1)}
        />
        <button className="remove" onClick={() => remove(product.id)}>
          <Icon name="trash" size={17} /> REMOVE
        </button>
      </div>
    </article>
  )
}
