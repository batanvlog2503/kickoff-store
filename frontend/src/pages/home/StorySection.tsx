// Khối câu chuyện thương hiệu
import { useNavigate } from 'react-router'
import { Icon } from '../../components/common/Icon.tsx'
import { photos } from '../../mocks/photos.ts'

export function StorySection() {
  const navigate = useNavigate()

  return (
    <section className="story">
      <img src={photos.story} alt="Football fans in a packed stadium" />
      <div className="story-overlay" />
      <div className="story-copy">
        <span>OUR MANIFESTO</span>
        <h2>
          FOOTBALL IS
          <br />
          MORE THAN
          <br />
          <em>A GAME.</em>
        </h2>
        <p>
          It is memory. It is belonging. It is the shirt you never forget. We curate jerseys that
          carry stories — from legendary nights to the next generation.
        </p>
        <button className="text-link" onClick={() => navigate('/info/our-story')}>
          DISCOVER OUR STORY <Icon name="arrow" />
        </button>
      </div>
    </section>
  )
}
