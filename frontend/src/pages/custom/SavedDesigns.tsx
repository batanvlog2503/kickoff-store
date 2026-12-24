// Các thiết kế khách đã lưu
import { JerseyPreview } from '../../components/product/JerseyPreview.tsx'
import type { Design } from '../../types/design.ts'

export function SavedDesigns({
  designs,
  onEdit,
  onDelete,
}: {
  designs: Design[]
  onEdit: (design: Design) => void
  onDelete: (design: Design) => void
}) {
  return (
    <section className="saved-designs">
      <h2>YOUR DESIGNS</h2>
      <div>
        {designs.map((design) => (
          <article key={design.id}>
            <JerseyPreview look={design} />
            <h3>{design.designName}</h3>
            <button className="text-button" onClick={() => onEdit(design)}>
              EDIT
            </button>{' '}
            <button className="text-button" onClick={() => onDelete(design)}>
              DELETE
            </button>
          </article>
        ))}
      </div>
    </section>
  )
}
