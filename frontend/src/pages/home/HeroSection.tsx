// Ảnh lớn đầu trang
import { Icon } from '../../components/common/Icon.tsx'
import { photos } from '../../mocks/photos.ts'
import type { Page } from '../../types/navigation.ts'

export function HeroSection({ go }: { go: (p: Page) => void }) {
  return (
    <section className="hero">
      <img src={photos.hero} alt="Footballer wearing a red jersey" />
      <div className="hero-shade" />
      <div className="hero-copy">
        <span className="eyebrow">THE 2025 COLLECTION</span>
        <h1>
          WEAR YOUR
          <br />
          <em>PASSION.</em>
        </h1>
        <p>More than a jersey. It's your identity.</p>
        <button className="btn white" onClick={() => go("shop")}>
          EXPLORE COLLECTION <Icon name="arrow" />
        </button>
      </div>
      <div className="hero-index">
        <span>01</span>
        <div>
          <i />
        </div>
        <span>03</span>
      </div>
      <span className="scroll-note">SCROLL TO DISCOVER</span>
    </section>
  )
}
