// Danh sách ngắn các món trong Order Summary: tên, size x số lượng, thành tiền
import type { CartItem } from '../../types/product.ts'
import { formatPrice } from '../../utils/format.ts'

export function SummaryItems({ items }: { items: CartItem[] }) {
  return (
    <ul className="summary-items">
      {items.map((item) => (
        <li key={item.id}>
          <div>
            <b>{item.design?.designName ?? item.product.name}</b>
            <span>
              Size {item.variant.size} × {item.quantity}
            </span>
          </div>
          <b>{formatPrice(item.lineTotal)}</b>
        </li>
      ))}
    </ul>
  )
}
