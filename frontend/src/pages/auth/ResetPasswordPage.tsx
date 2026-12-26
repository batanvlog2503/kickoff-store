// Đặt mật khẩu mới. Người dùng tới đây từ link trong email: /reset-password?token=...
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { resetPassword } from '../../api/auth.ts'
import { getError } from '../../api/errors.ts'
import { Spinner } from '../../components/common/Spinner.tsx'
import { AuthField } from './AuthField.tsx'
import { AuthLayout } from './AuthLayout.tsx'

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') ?? ''
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const [sending, setSending] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (password.length < 8) {
      setError('Use at least 8 characters')
      return
    }
    setSending(true)
    try {
      await resetPassword(token, password)
      setDone(true)
    } catch (failure) {
      setError(getError(failure).message)
    } finally {
      setSending(false)
    }
  }

  return (
    <AuthLayout
      title="NEW PASSWORD"
      text={done ? 'Your password has been changed.' : 'Choose a new password for your account.'}
    >
      {done ? (
        <p className="switch">
          <Link to="/login">SIGN IN</Link>
        </p>
      ) : (
        <form onSubmit={(event) => void handleSubmit(event)} noValidate>
          <AuthField
            type="password"
            id="password"
            label="New password"
            autoComplete="new-password"
            value={password}
            onChange={setPassword}
            error={error || undefined}
            hint="At least 8 characters"
          />
          <button className="btn dark" disabled={sending}>
            CHANGE PASSWORD {sending && <Spinner />}
          </button>
        </form>
      )}
    </AuthLayout>
  )
}
