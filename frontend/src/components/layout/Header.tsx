// Thanh khuyến mãi, logo, menu, icon giỏ hàng
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { FREE_DELIVERY_FROM } from '../../utils/cartTotals.ts'
import { formatPrice } from '../../utils/format.ts'
import { Icon } from '../common/Icon.tsx'

const navItems = [
  { label: "Home", path: "/" },
  { label: "Shop", path: "/shop" },
  { label: "Clubs", path: "/shop?category=Club+Jerseys" },
  { label: "National Teams", path: "/shop?category=National+Teams" },
  { label: "Retro Jerseys", path: "/shop?category=Retro+Jerseys" },
  { label: "Custom Jersey", path: "/shop?category=Custom+Jerseys" },
];

export function Header({
  bagCount,
  wishCount,
}: {
  bagCount: number;
  wishCount: number;
}) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const currentPath = location.pathname + location.search;

  const goFromMenu = (path: string) => {
    navigate(path);
    setOpen(false); // đóng menu trên điện thoại
  };
  return (
    <>
      <div className="promo">
        FREE EXPRESS SHIPPING ON ORDERS OVER {formatPrice(FREE_DELIVERY_FROM)}{' '}
        <Link to="/shop">— SHOP NOW</Link>
      </div>
      <header className="header">
        <button className="logo" onClick={() => navigate("/")}>
          <i>K</i>
          <span>
            KICKOFF
            <br />
            STORE
          </span>
        </button>
        <nav className={open ? "nav open" : "nav"}>
          {navItems.map((item) => (
            <button
              key={item.label}
              className={currentPath === item.path ? "active" : ""}
              onClick={() => goFromMenu(item.path)}
            >
              {item.label}
            </button>
          ))}
          {/* Trên điện thoại icon tài khoản bị ẩn nên đưa vào menu */}
          <button className="mobile-only" onClick={() => goFromMenu("/profile")}>
            Account
          </button>
        </nav>
        <div className="header-actions">
          <button aria-label="Search" onClick={() => navigate("/shop")}>
            <Icon name="search" />
          </button>
          <button aria-label="Account" onClick={() => navigate("/profile")}>
            <Icon name="user" />
          </button>
          <button aria-label="Wishlist" onClick={() => navigate("/wishlist")} className="count-wrap">
            <Icon name="heart" />
            {wishCount > 0 && <b>{wishCount}</b>}
          </button>
          <button aria-label="Shopping bag" onClick={() => navigate("/cart")} className="count-wrap">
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
