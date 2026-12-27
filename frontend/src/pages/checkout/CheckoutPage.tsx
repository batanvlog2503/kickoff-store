// Thanh toán
import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import type { Cart } from '../../api/cart.ts'
import type { AppliedCoupon } from '../../api/coupons.ts'
import { Icon } from '../../components/common/Icon.tsx'
import { Loading } from '../../components/common/Loading.tsx'
import { VerifyEmailNotice } from '../../components/common/VerifyEmailNotice.tsx'
import { photos } from '../../mocks/photos.ts'
import type { Page } from '../../types/navigation.ts'
import type { User } from '../../types/user.ts'
import type { Order } from '../../types/order.ts'
import { getDeliveryFee } from '../../utils/cartTotals.ts'
import { formatPrice } from '../../utils/format.ts'
import { CheckoutForm } from './CheckoutForm.tsx'

export function CheckoutPage({
  go,
  user,
  reloadUser,
  cart,
  isLoaded,
  onOrdered,
}: {
  go: (page: Page) => void
  user: User
  reloadUser: () => Promise<void>
  cart: Cart
  isLoaded: boolean
  onOrdered: () => void
}) {
  const navigate = useNavigate()
  const [ordered, setOrdered] = useState(false)
  const [coupon, setCoupon] = useState<AppliedCoupon | null>(null)
  const discount = coupon?.discountAmount ?? 0

  function handleOrdered(order: Order) {
    setOrdered(true)
    onOrdered()
    // replace: bấm nút quay lại của trình duyệt sẽ không về form đã gửi
    navigate(`/orders/${order.id}`, { replace: true, state: { justOrdered: true } })
  }

  if (!isLoaded) return <Loading text="LOADING..." />
  // Đặt xong thì giỏ trống, lúc đó đang chuyển sang trang đơn hàng nên không về giỏ
  if (cart.items.length === 0 && !ordered) return <Navigate to="/cart" replace />

  return (
    <main className="checkout-page">
      <button className="back" onClick={() => go('cart')}>
        <Icon name="left" /> BACK TO BAG
      </button>
      <div className="checkout-head">
        <span>SECURE CHECKOUT</span>
        <h1>FINISH STRONG.</h1>
      </div>
      {!user.emailVerified && <VerifyEmailNotice email={user.email} onCheck={reloadUser} />}
      <div className="checkout-grid">
        <CheckoutForm
          subtotal={cart.subtotal}
          canOrder={user.emailVerified}
          coupon={coupon}
          onCouponChange={setCoupon}
          onOrdered={handleOrdered}
        />
        <aside className="checkout-art">
          <img src={photos.redSmoke} alt="Football supporters with red smoke" />
          <div>
            <span>YOUR ORDER · {cart.totalQuantity} ITEMS</span>
            <h2>{formatPrice(cart.subtotal - discount + getDeliveryFee(cart.subtotal))}</h2>
          </div>
        </aside>
      </div>
    </main>
  )
}
