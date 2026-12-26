// Tóm tắt đơn hàng bên phải giỏ hàng
import { Link } from 'react-router'
import type { Cart } from '../../api/cart.ts'
import { Icon } from '../../components/common/Icon.tsx'
import { getDeliveryFee } from '../../utils/cartTotals.ts'
import { formatPrice } from '../../utils/format.ts'
import { FreeDeliveryBar } from './FreeDeliveryBar.tsx'
import { SummaryItems } from './SummaryItems.tsx'

export function CartSummary({ cart, onCheckout }: { cart: Cart; onCheckout: () => void }) {
  const { items, totalQuantity, subtotal, hasIssues } = cart
  const deliveryFee = getDeliveryFee(subtotal)

  return (
    <aside className="summary">
      <h2>ORDER SUMMARY</h2>

      {/* Phần 1: các món đang mua */}
      <SummaryItems items={items} />
      <FreeDeliveryBar subtotal={subtotal} />

      {/* Phần 2: tính tiền */}
      <div className="summary-row">
        <span>
          Subtotal ({totalQuantity} {totalQuantity === 1 ? 'item' : 'items'})
        </span>
        <b>{formatPrice(subtotal)}</b>
      </div>
      <div className="summary-row">
        <span>Delivery</span>
        <b>{deliveryFee === 0 ? 'FREE' : formatPrice(deliveryFee)}</b>
      </div>
      <div className="summary-row">
        <span>Discount code</span>
        <span>Added at checkout</span>
      </div>
      <div className="summary-row total">
        <span>TOTAL</span>
        <b>{formatPrice(subtotal + deliveryFee)}</b>
      </div>

      {/* Phần 3: nút đặt hàng. Có món hết hàng thì phải xử lý trước */}
      {hasIssues && (
        <p className="field-error">Remove or reduce the unavailable items to continue.</p>
      )}
      <button className="btn red-btn" disabled={hasIssues} onClick={onCheckout}>
        CHECKOUT SECURELY <Icon name="arrow" />
      </button>

      {/* Phần 4: thông tin thêm */}
      <ul className="summary-notes">
        <li>
          <Icon name="card" size={18} /> Cash on delivery or bank transfer
        </li>
        <li>
          <Icon name="box" size={18} />
          <Link to="/info/delivery">30-day returns</Link>
        </li>
      </ul>
    </aside>
  )
}
