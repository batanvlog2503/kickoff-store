// Giỏ hàng
import type { Cart } from '../../api/cart.ts'
import { EmptyState } from '../../components/common/EmptyState.tsx'
import { PageMessage } from '../../components/common/PageMessage.tsx'
import type { Page } from '../../types/navigation.ts'
import { CartItemRow } from './CartItemRow.tsx'
import { CartSummary } from './CartSummary.tsx'

export function CartPage({
  cart,
  isLoaded,
  go,
  remove,
  updateQty,
}: {
  cart: Cart
  isLoaded: boolean
  go: (p: Page) => void
  remove: (itemId: string) => void
  updateQty: (itemId: string, quantity: number) => void
}) {
  if (!isLoaded) return <PageMessage text="LOADING YOUR BAG..." />
  if (cart.items.length === 0) {
    return (
      <EmptyState
        title="YOUR BAG IS EMPTY"
        text="The next iconic shirt is waiting for you."
        action="SHOP JERSEYS"
        go={() => go('shop')}
      />
    )
  }

  return (
    <main className="cart-page">
      <div className="cart-title">
        <span>YOUR SELECTION</span>
        <h1>
          SHOPPING BAG <sup>{cart.totalQuantity}</sup>
        </h1>
      </div>
      <div className="cart-layout">
        <div className="cart-items">
          {cart.items.map((item) => (
            <CartItemRow key={item.id} item={item} remove={remove} updateQty={updateQty} />
          ))}
        </div>
        <CartSummary
          subtotal={cart.subtotal}
          hasIssues={cart.hasIssues}
          onCheckout={() => go('checkout')}
        />
      </div>
    </main>
  )
}
