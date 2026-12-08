import { Link } from 'react-router'
import { Logo } from './Logo.tsx'

export function Header() {
  return (
    <>
      <div className="promo">MIỄN PHÍ VẬN CHUYỂN CHO ĐƠN TỪ 1.000.000 ₫</div>
      <header className="site-header">
        <Logo />
        {/* Thiết kế còn Clubs, Retro, giỏ hàng...: thêm khi làm các trang đó */}
        <Link to="/" className="header-link">
          Cửa hàng
        </Link>
      </header>
    </>
  )
}
