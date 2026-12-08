// Thanh toán
import { useState } from 'react'
import type { Page } from '../../types/navigation.ts'
import { Icon } from '../../components/common/Icon.tsx'
import { photos } from '../../mocks/photos.ts'

export function CheckoutPage({ go }: { go: (p: Page) => void }) {
  const [done, setDone] = useState(false);
  if (done)
    return (
      <div className="success-page">
        <span>
          <Icon name="check" size={35} />
        </span>
        <p>ORDER #KS-250418</p>
        <h1>YOU'RE ALL SET.</h1>
        <p>Your new colours are on the way. A confirmation has been sent to your email.</p>
        <button className="btn dark" onClick={() => go("home")}>
          BACK TO HOME
        </button>
      </div>
    );
  return (
    <main className="checkout-page">
      <button className="back" onClick={() => go("cart")}>
        <Icon name="left" /> BACK TO BAG
      </button>
      <div className="checkout-head">
        <span>SECURE CHECKOUT</span>
        <h1>FINISH STRONG.</h1>
      </div>
      <div className="checkout-grid">
        <div className="form-area">
          <h2>1. CONTACT</h2>
          <input placeholder="Email address" />
          <h2>2. DELIVERY</h2>
          <div className="two">
            <input placeholder="First name" />
            <input placeholder="Last name" />
          </div>
          <input placeholder="Address" />
          <div className="two">
            <input placeholder="City" />
            <input placeholder="Postal code" />
          </div>
          <select>
            <option>Vietnam</option>
            <option>United States</option>
            <option>United Kingdom</option>
          </select>
          <h2>3. PAYMENT</h2>
          <div className="payment-choice">
            <b>CREDIT / DEBIT CARD</b>
            <span>VISA · MC</span>
          </div>
          <input placeholder="Card number" />
          <div className="two">
            <input placeholder="MM / YY" />
            <input placeholder="CVC" />
          </div>
          <button className="btn red-btn" onClick={() => setDone(true)}>
            PLACE ORDER <Icon name="arrow" />
          </button>
        </div>
        <aside className="checkout-art">
          <img src={photos.redSmoke} alt="Football supporters with red smoke" />
          <div>
            <span>YOUR ORDER</span>
            <h2>
              MADE FOR
              <br />
              THE MOMENT.
            </h2>
          </div>
        </aside>
      </div>
    </main>
  );
}
