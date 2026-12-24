// Chân trang
import { useNavigate } from 'react-router'
import { NewsletterForm } from './NewsletterForm.tsx'

const shopLinks = [
  { label: 'New arrivals', path: '/shop?sort=Newest+Arrivals' },
  { label: 'Club jerseys', path: '/shop?category=Club+Jerseys' },
  { label: 'National teams', path: '/shop?category=National+Teams' },
  { label: 'Retro', path: '/shop?category=Retro+Jerseys' },
]

export function Footer({ openSizeGuide }: { openSizeGuide: () => void }) {
  const navigate = useNavigate()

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
          {shopLinks.map((link) => (
            <button key={link.label} onClick={() => navigate(link.path)}>
              {link.label}
            </button>
          ))}
        </div>
        <div>
          <h4>HELP</h4>
          <button onClick={() => navigate('/info/delivery')}>Delivery & returns</button>
          <button onClick={openSizeGuide}>Size guide</button>
          <button onClick={() => navigate('/info/contact')}>Contact us</button>
          <button onClick={() => navigate('/info/faqs')}>FAQs</button>
        </div>
        <NewsletterForm />
      </div>
      <div className="footer-bottom">
        <span>© 2026 KICKOFF STORE</span>
        <span>VIETNAM / VND</span>
        <span>PRIVACY · TERMS</span>
      </div>
    </footer>
  )
}
