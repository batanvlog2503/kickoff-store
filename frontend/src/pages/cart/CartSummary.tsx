// Tóm tắt tiền bên phải giỏ hàng
import { Icon } from '../../components/common/Icon.tsx'
import { getDeliveryFee } from '../../utils/cartTotals.ts'
import { formatPrice } from '../../utils/format.ts'

export function CartSummary({
  subtotal,
  hasIssues,
  onCheckout,
}: {
  subtotal: number
  hasIssues: boolean // có món hết hàng thì phải xử lý trước khi đặt
  onCheckout: () => void
}) {
  const deliveryFee = getDeliveryFee(subtotal)

  return (
    <aside className="summary">
      <h2>ORDER SUMMARY</h2>
      <div>
        <span>Subtotal</span>
        <b>{formatPrice(subtotal)}</b>
      </div>
      <div>
        <span>Delivery</span>
        <b>{deliveryFee === 0 ? 'FREE' : formatPrice(deliveryFee)}</b>
      </div>
      <div className="total">
        <span>TOTAL</span>
        <b>{formatPrice(subtotal + deliveryFee)}</b>
      </div>
      <button className="btn red-btn" disabled={hasIssues} onClick={onCheckout}>
        CHECKOUT SECURELY <Icon name="arrow" />
      </button>
      <p>
        {hasIssues
          ? 'Remove or reduce the unavailable items to continue.'
          : 'Secure payment · Easy 30-day returns'}
      </p>
    </aside>
  )
}
