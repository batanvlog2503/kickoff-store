// Hồ sơ người dùng
import type { Page } from '../../types/navigation.ts'
import { Icon } from '../../components/common/Icon.tsx'
import { products } from '../../mocks/products.ts'

export function ProfilePage({ go }: { go: (p: Page) => void }) {
  return (
    <main className="profile-page">
      <aside>
        <div className="avatar">NK</div>
        <h2>NGUYEN KHOA</h2>
        <p>Member since 2024</p>
        {["OVERVIEW", "ORDERS", "SAVED ITEMS", "ADDRESSES", "ACCOUNT SETTINGS"].map((x, i) => (
          <button key={x} className={i === 0 ? "active" : ""}>
            {x}
            <Icon name="arrow" size={16} />
          </button>
        ))}
        <button className="signout" onClick={() => go("home")}>
          SIGN OUT
        </button>
      </aside>
      <div className="profile-main">
        <span className="kicker red">GOOD MORNING</span>
        <h1>
          WELCOME BACK,
          <br />
          KHOA.
        </h1>
        <div className="profile-stats">
          <div>
            <b>03</b>
            <span>ORDERS</span>
          </div>
          <div>
            <b>02</b>
            <span>WISHLIST</span>
          </div>
          <div>
            <b>250</b>
            <span>KICKOFF POINTS</span>
          </div>
        </div>
        <div className="orders-head">
          <h2>RECENT ORDERS</h2>
          <button>VIEW ALL</button>
        </div>
        <article className="order">
          <img src={products[0].image} />
          <div>
            <span>ORDER #KS-240982</span>
            <h3>{products[0].name}</h3>
            <p>Placed 18 April 2025 · 1 item</p>
          </div>
          <div>
            <span className="status">DELIVERED</span>
            <b>${products[0].price}</b>
          </div>
        </article>
      </div>
    </main>
  );
}
