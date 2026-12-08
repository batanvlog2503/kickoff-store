// Thanh khuyến mãi, logo, menu, icon giỏ hàng
import { useState } from 'react'
import type { Page } from '../../types/navigation.ts'
import { Icon } from '../common/Icon.tsx'

export function Header({
  page,
  go,
  bagCount,
  wishCount,
}: {
  page: Page;
  go: (p: Page) => void;
  bagCount: number;
  wishCount: number;
}) {
  const [open, setOpen] = useState(false);
  const nav = ["Home", "Shop", "Clubs", "National Teams", "Retro Jerseys", "Custom Jersey"];
  return (
    <>
      <div className="promo">
        FREE EXPRESS SHIPPING ON ORDERS OVER $150 <span>— SHOP NOW</span>
      </div>
      <header className="header">
        <button className="logo" onClick={() => go("home")}>
          <i>K</i>
          <span>
            KICKOFF
            <br />
            STORE
          </span>
        </button>
        <nav className={open ? "nav open" : "nav"}>
          {nav.map((item, i) => (
            <button
              key={item}
              className={(page === "home" && i === 0) || (page === "shop" && i > 0) ? "active" : ""}
              onClick={() => {
                go(i === 0 ? "home" : "shop");
                setOpen(false);
              }}
            >
              {item}
            </button>
          ))}
        </nav>
        <div className="header-actions">
          <button aria-label="Search" onClick={() => go("shop")}>
            <Icon name="search" />
          </button>
          <button aria-label="Account" onClick={() => go("login")}>
            <Icon name="user" />
          </button>
          <button aria-label="Wishlist" onClick={() => go("wishlist")} className="count-wrap">
            <Icon name="heart" />
            {wishCount > 0 && <b>{wishCount}</b>}
          </button>
          <button aria-label="Shopping bag" onClick={() => go("cart")} className="count-wrap">
            <Icon name="bag" />
            {bagCount > 0 && <b>{bagCount}</b>}
          </button>
          <button aria-label="Menu" className="menu-toggle" onClick={() => setOpen(!open)}>
            <Icon name={open ? "close" : "menu"} />
          </button>
        </div>
      </header>
    </>
  );
}
