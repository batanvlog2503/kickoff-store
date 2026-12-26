// Thanh cho biết còn mua thêm bao nhiêu thì được miễn phí giao hàng
import { FREE_DELIVERY_FROM } from '../../utils/cartTotals.ts'
import { formatPrice } from '../../utils/format.ts'

export function FreeDeliveryBar({ subtotal }: { subtotal: number }) {
  const missing = FREE_DELIVERY_FROM - subtotal
  const percent = Math.min((subtotal / FREE_DELIVERY_FROM) * 100, 100) // không vượt quá 100%

  return (
    <div className="free-delivery">
      <p>
        {missing > 0 ? (
          <>
            Add <b>{formatPrice(missing)}</b> more for free delivery
          </>
        ) : (
          <b>You have free delivery</b>
        )}
      </p>
      <div className="free-delivery-track">
        <i style={{ width: `${percent}%` }} />
      </div>
    </div>
  )
}
