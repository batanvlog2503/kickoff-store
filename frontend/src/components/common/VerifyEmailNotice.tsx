// Nhắc khách xác nhận email. Hiện ở trang hồ sơ và trang thanh toán
import { useState } from 'react'
import { resendVerification } from '../../api/auth.ts'
import { getError } from '../../api/errors.ts'

export function VerifyEmailNotice({
  email,
  onCheck,
}: {
  email: string
  onCheck: () => Promise<void> // tải lại hồ sơ
}) {
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)

  async function sendAgain() {
    setSending(true)
    try {
      await resendVerification()
      setMessage('A new link is on its way.')
    } catch (failure) {
      setMessage(getError(failure).message)
    } finally {
      setSending(false)
    }
  }

  // Khách có thể bấm link trên điện thoại, trang này không tự biết nên cần nút kiểm tra.
  // Xác nhận rồi thì cả khung này biến mất
  async function check() {
    setSending(true)
    try {
      await onCheck()
      setMessage('Not verified yet. Please open the link in your email.')
    } catch (failure) {
      setMessage(getError(failure).message)
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="verify-notice" role="status">
      <b>VERIFY YOUR EMAIL TO PLACE ORDERS</b>
      <p>We sent a link to {email}. Check your spam folder too.</p>
      <button type="button" disabled={sending} onClick={() => void check()}>
        I HAVE VERIFIED
      </button>
      <button type="button" disabled={sending} onClick={() => void sendAgain()}>
        SEND AGAIN
      </button>
      {message && <small>{message}</small>}
    </div>
  )
}
