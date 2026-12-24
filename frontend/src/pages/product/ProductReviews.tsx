// Đánh giá của khách ở cuối trang chi tiết
import { getReviews } from '../../api/account.ts'
import { useLoad } from '../../hooks/useLoad.ts'
import { formatDate } from '../../utils/format.ts'

export function ProductReviews({ productId }: { productId: string }) {
  const { data, error } = useLoad(() => getReviews(productId), productId)

  return (
    <section className="reviews">
      <h2>REVIEWS</h2>
      {error && <p className="tab-note">{error}</p>}
      {data && data.total === 0 && (
        <p className="tab-note">No reviews yet. Customers can review a jersey after delivery.</p>
      )}
      {data && data.total > 0 && (
        <p className="review-average">
          <b>{data.average}</b> / 5 · {data.total} {data.total === 1 ? 'review' : 'reviews'}
        </p>
      )}
      {data?.items.map((review) => (
        <article key={review.id}>
          <b aria-label={`${review.rating} out of 5`}>{'★'.repeat(review.rating)}</b>
          <p>{review.comment}</p>
          <small>
            {review.authorName} · {formatDate(review.createdAt)}
          </small>
        </article>
      ))}
    </section>
  )
}
