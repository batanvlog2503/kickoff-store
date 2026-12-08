// Chân trang
import type { Page } from '../../types/navigation.ts'
import { Icon } from '../common/Icon.tsx'

export function Footer({ go }: { go: (p: Page) => void }) {
  return (
    <footer>
      <div className="footer-top">
        <div className="footer-brand">
          <div className="logo light">
            <i>K</i>
            <span>
              KICKOFF
              <br />
              STORE
            </span>
          </div>
          <p>
            Football culture, worn your way.
            <br />
            Authentic jerseys. Global delivery.
          </p>
        </div>
        <div>
          <h4>SHOP</h4>
          <button onClick={() => go("shop")}>New arrivals</button>
          <button onClick={() => go("shop")}>Club jerseys</button>
          <button onClick={() => go("shop")}>National teams</button>
          <button onClick={() => go("shop")}>Retro</button>
        </div>
        <div>
          <h4>HELP</h4>
          <button>Delivery & returns</button>
          <button>Size guide</button>
          <button>Contact us</button>
          <button>FAQs</button>
        </div>
        <div className="newsletter">
          <h4>GET 10% OFF YOUR FIRST ORDER</h4>
          <p>Join our community for first access and football stories.</p>
          <div>
            <input placeholder="Email address" />
            <button aria-label="Subscribe">
              <Icon name="arrow" />
            </button>
          </div>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© 2025 KICKOFF STORE</span>
        <span>VIETNAM / USD</span>
        <span>PRIVACY · TERMS</span>
      </div>
    </footer>
  );
}
