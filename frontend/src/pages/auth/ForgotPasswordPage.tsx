// Nhập email để nhận link đặt lại mật khẩu
import { useState } from 'react'
import type { FormEvent } from 'react'
import { forgotPassword } from '../../api/auth.ts'
import { getError } from '../../api/errors.ts'
import { Spinner } from '../../components/common/Spinner.tsx'
import { isEmail } from '../../utils/validate.ts'
import { AuthField } from './AuthField.tsx'
import { AuthLayout } from './AuthLayout.tsx'

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const [sending, setSending] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!isEmail(email)) {
      setError('Enter a valid email address')
      return
    }
    setSending(true)
    try {
      await forgotPassword(email.trim())
      setSent(true)
    } catch (failure) {
      setError(getError(failure).message)
    } finally {
      setSending(false)
    }
  }

  return (
    <AuthLayout
      title="RESET PASSWORD"
      text={
        sent
          ? 'If this email has an account, a link is on its way. It works for one hour.'
          : 'Enter your email and we will send you a link.'
      }
    >
      {!sent && (
        <form onSubmit={(event) => void handleSubmit(event)} noValidate>
          <AuthField
            type="email"
            id="email"
            label="Email address"
            autoComplete="email"
            value={email}
            onChange={setEmail}
            error={error || undefined}
          />
          <button className="btn dark" disabled={sending}>
            SEND LINK {sending && <Spinner />}
          </button>
        </form>
      )}
    </AuthLayout>
  )
}
