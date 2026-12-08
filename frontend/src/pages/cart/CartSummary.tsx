// Tóm tắt tiền bên phải giỏ hàng
import { Icon } from '../../components/common/Icon.tsx'

export function CartSummary({ subtotal, onCheckout }: { subtotal: number; onCheckout: () => void }) {
  return (
    <aside className="summary">
      <h2>ORDER SUMMARY</h2>
      <div>
        <span>Subtotal</span>
        <b>${subtotal}</b>
      </div>
      <div>
        <span>Delivery</span>
        <b>{subtotal >= 150 ? "FREE" : "$15"}</b>
      </div>
      <div className="total">
        <span>TOTAL</span>
        <b>${subtotal >= 150 ? subtotal : subtotal + 15}</b>
      </div>
      <button className="btn red-btn" onClick={onCheckout}>
        CHECKOUT SECURELY <Icon name="arrow" />
      </button>
      <p>Secure payment · Easy 30-day returns</p>
    </aside>
  )
}
