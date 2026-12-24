// Ô mời đăng ký thành viên ở chân trang: nhập email rồi sang trang đăng ký,
// email được điền sẵn ở đó
import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { Icon } from '../common/Icon.tsx'

export function NewsletterForm() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')

  function handleSubmit(event: FormEvent) {
    event.preventDefault() // không cho trình duyệt tải lại trang
    navigate('/login', { state: { register: true, email } })
  }

  return (
    <div className="newsletter">
      <h4>JOIN KICKOFF MEMBERS</h4>
      <p>Save your favourites, track your orders and check out faster.</p>
      <form onSubmit={handleSubmit} noValidate>
        <input
          type="email"
          placeholder="Email address"
          aria-label="Your email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <button aria-label="Create an account">
          <Icon name="arrow" />
        </button>
      </form>
    </div>
  )
}
