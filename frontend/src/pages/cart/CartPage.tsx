// Giỏ hàng
import { EmptyState } from '../../components/common/EmptyState.tsx'
import type { Page } from '../../types/navigation.ts'
import type { CartItem } from '../../types/product.ts'
import { CartItemRow } from './CartItemRow.tsx'
import { CartSummary } from './CartSummary.tsx'

export function CartPage({
  items,
  go,
  remove,
  updateQty,
}: {
  items: CartItem[];
  go: (p: Page) => void;
  remove: (id: number) => void;
  updateQty: (id: number, d: number) => void;
}) {
  const subtotal = items.reduce((a, x) => a + x.product.price * x.qty, 0);
  if (!items.length)
    return (
      <EmptyState
        title="YOUR BAG IS EMPTY"
        text="The next iconic shirt is waiting for you."
        action="SHOP JERSEYS"
        go={() => go("shop")}
      />
    );
  return (
    <main className="cart-page">
      <div className="cart-title">
        <span>YOUR SELECTION</span>
        <h1>
          SHOPPING BAG <sup>{items.reduce((a, x) => a + x.qty, 0)}</sup>
        </h1>
      </div>
      <div className="cart-layout">
        <div className="cart-items">
          {items.map((item) => (
            <CartItemRow key={item.product.id} item={item} remove={remove} updateQty={updateQty} />
          ))}
        </div>
        <CartSummary subtotal={subtotal} onCheckout={() => go("checkout")} />
      </div>
    </main>
  );
}
