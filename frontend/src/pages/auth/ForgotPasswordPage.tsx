// Nhập email để nhận link đặt lại mật khẩu
import { useState } from 'react'
import type { FormEvent } from 'react'
import { forgotPassword } from '../../api/auth.ts'
import { getError } from '../../api/errors.ts'
import { FormField } from '../../components/common/FormField.tsx'
import { isEmail } from '../../utils/validate.ts'
import { AuthLayout } from './AuthLayout.tsx'

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!isEmail(email)) {
      setError('Enter a valid email address')
      return
    }
    try {
      await forgotPassword(email.trim())
      setSent(true)
    } catch (failure) {
      setError(getError(failure).message)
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
          <FormField
            type="email"
            placeholder="Email address"
            autoComplete="email"
            value={email}
            onChange={setEmail}
            error={error || undefined}
          />
          <button className="btn dark">SEND LINK</button>
        </form>
      )}
    </AuthLayout>
  )
}
