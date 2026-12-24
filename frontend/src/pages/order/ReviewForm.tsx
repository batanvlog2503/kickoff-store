// Form đánh giá một món hàng đã nhận
import { useState } from 'react'
import { createReview } from '../../api/account.ts'
import { getError } from '../../api/errors.ts'

export function ReviewForm({ orderItemId }: { orderItemId: string }) {
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [message, setMessage] = useState('')
  const [done, setDone] = useState(false)

  async function handleSubmit() {
    try {
      await createReview(orderItemId, rating, comment)
      setDone(true)
      setMessage('Thank you for your review.')
    } catch (failure) {
      setMessage(getError(failure).message)
    }
  }

  if (done) return <p className="tab-note">{message}</p>
  return (
    <div className="review-form">
      <select
        aria-label="Rating"
        value={rating}
        onChange={(event) => setRating(Number(event.target.value))}
      >
        {[5, 4, 3, 2, 1].map((value) => (
          <option key={value} value={value}>
            {'★'.repeat(value)}
          </option>
        ))}
      </select>
      <input
        aria-label="Comment"
        placeholder="How is the jersey?"
        maxLength={1000}
        value={comment}
        onChange={(event) => setComment(event.target.value)}
      />
      <button onClick={() => void handleSubmit()}>SEND REVIEW</button>
      {message && <small className="field-error">{message}</small>}
    </div>
  )
}
