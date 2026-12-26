// Đăng nhập và đăng ký
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import { getError } from '../../api/errors.ts'
import { Icon } from '../../components/common/Icon.tsx'
import { Loading } from '../../components/common/Loading.tsx'
import { Spinner } from '../../components/common/Spinner.tsx'
import type { useAuth } from '../../hooks/useAuth.ts'
import { AuthField } from './AuthField.tsx'
import { AuthLayout } from './AuthLayout.tsx'
import { GoogleButton } from './GoogleButton.tsx'
import { validateAuth } from './validateAuth.ts'
import type { AuthErrors, AuthForm } from './validateAuth.ts'

// Trang trước gửi kèm khi chuyển tới đây
type LoginState = { from?: string; register?: boolean; email?: string } | null

export function LoginPage({ auth }: { auth: ReturnType<typeof useAuth> }) {
  const state = useLocation().state as LoginState
  const [register, setRegister] = useState(state?.register === true)
  const [form, setForm] = useState<AuthForm>({
    fullName: '',
    email: state?.email ?? '',
    password: '',
  })
  const [errors, setErrors] = useState<AuthErrors>({})
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)

  if (!auth.ready) return <Loading text="LOADING..." />

  // Đăng nhập xong thì quay lại trang đang xem dở
  if (auth.user) {
    return <Navigate to={state?.from ?? '/profile'} replace />
  }

  // Sửa một ô, các ô khác giữ nguyên
  function updateField(field: keyof AuthForm, value: string) {
    setForm({ ...form, [field]: value })
  }

  function switchMode() {
    setRegister(!register)
    setErrors({})
    setMessage('')
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()

    // Bước 1: kiểm tra, có lỗi thì dừng
    const newErrors = validateAuth(form, register)
    setErrors(newErrors)
    if (Object.keys(newErrors).length > 0) return

    // Bước 2: gọi API
    setSending(true)
    setMessage('')
    const email = form.email.trim()
    try {
      if (register) {
        await auth.signUp(form.fullName.trim(), email, form.password)
      } else {
        await auth.signIn(email, form.password)
      }
    } catch (failure) {
      setMessage(getError(failure).message)
      setSending(false)
    }
  }

  // Khách vừa chọn xong tài khoản Google
  async function handleGoogle(credential: string) {
    setSending(true)
    setMessage('')
    try {
      await auth.signInWithGoogle(credential)
    } catch (failure) {
      setMessage(getError(failure).message)
      setSending(false)
    }
  }

  return (
    <AuthLayout
      title={register ? 'CREATE ACCOUNT' : 'WELCOME BACK'}
      text={
        register
          ? 'One account. Every advantage.'
          : 'Sign in to access your orders and member benefits.'
      }
    >
      <form onSubmit={(event) => void handleSubmit(event)} noValidate>
        {register && (
          <AuthField
            id="fullName"
            label="Full name"
            autoComplete="name"
            value={form.fullName}
            onChange={(value) => updateField('fullName', value)}
            error={errors.fullName}
          />
        )}
        <AuthField
          type="email"
          id="email"
          label="Email address"
          autoComplete="email"
          value={form.email}
          onChange={(value) => updateField('email', value)}
          error={errors.email}
        />
        <AuthField
          type="password"
          id="password"
          label="Password"
          autoComplete={register ? 'new-password' : 'current-password'}
          value={form.password}
          onChange={(value) => updateField('password', value)}
          error={errors.password}
          hint={register ? 'At least 8 characters' : undefined}
        />
        {!register && (
          <Link className="forgot" to="/forgot-password">
            Forgot your password?
          </Link>
        )}
        {message && (
          <p className="auth-message" role="alert">
            {message}
          </p>
        )}
        <button className="btn dark" disabled={sending}>
          {sending ? 'PLEASE WAIT...' : register ? 'CREATE ACCOUNT' : 'SIGN IN'}{' '}
          {sending ? <Spinner /> : <Icon name="arrow" />}
        </button>
      </form>
      <GoogleButton
        register={register}
        onSuccess={(credential) => void handleGoogle(credential)}
      />
      <p className="switch">
        {register ? 'Already a member?' : 'Not a member yet?'}{' '}
        <button onClick={switchMode}>{register ? 'SIGN IN' : 'JOIN US'}</button>
      </p>
    </AuthLayout>
  )
}
