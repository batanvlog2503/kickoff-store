// Trang thông tin: giao hàng, liên hệ, câu hỏi thường gặp, câu chuyện thương hiệu
import { useNavigate, useParams } from 'react-router'
import { EmptyState } from '../../components/common/EmptyState.tsx'
import { infoPages } from '../../mocks/info.ts'

export function InfoPage() {
  const navigate = useNavigate()
  const { slug } = useParams()
  const info = infoPages.find((page) => page.slug === slug)

  if (!info) {
    return (
      <EmptyState
        title="PAGE NOT FOUND"
        text="This page does not exist or has moved."
        action="BACK TO HOME"
        go={() => navigate('/')}
      />
    )
  }

  return (
    <main className="simple-page info-page">
      <div className="cart-title">
        <span>{info.label}</span>
        <h1>{info.title}</h1>
      </div>
      {info.sections.map((section) => (
        <section key={section.heading}>
          <h2>{section.heading}</h2>
          <p>{section.text}</p>
        </section>
      ))}
    </main>
  )
}
