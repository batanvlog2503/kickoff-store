// Bộ sưu tập nổi bật
import { useNavigate } from 'react-router'
import { Icon } from '../../components/common/Icon.tsx'
import { collections } from '../../mocks/collections.ts'
import type { Page } from '../../types/navigation.ts'

export function CollectionsSection({ go }: { go: (p: Page) => void }) {
  const navigate = useNavigate()

  return (
    <section className="section collections">
      <div className="section-head">
        <div>
          <span className="kicker">CHOOSE YOUR STORY</span>
          <h2>FEATURED COLLECTIONS</h2>
        </div>
        <button onClick={() => go("shop")}>
          VIEW ALL <Icon name="arrow" />
        </button>
      </div>
      <div className="collection-scroll">
        {collections.map((c, i) => (
          <article className={`collection c${i}`} key={c.title} onClick={() => navigate(c.path)}>
            <img src={c.image} alt={c.title} />
            <div>
              <span>{c.label}</span>
              <h3>{c.title}</h3>
              <button>
                SHOP COLLECTION <Icon name="arrow" size={17} />
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
