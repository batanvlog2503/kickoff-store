// Xác nhận email. Người dùng tới đây từ link trong thư: /verify-email?token=...
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { verifyEmail } from '../../api/auth.ts'
import { getError } from '../../api/errors.ts'
import { Loading } from '../../components/common/Loading.tsx'
import { AuthLayout } from './AuthLayout.tsx'

export function VerifyEmailPage({ onVerified }: { onVerified: () => Promise<void> }) {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') ?? ''
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')

  // Mở trang là gửi mã lên luôn. Lúc code, React chạy đoạn này hai lần,
  // không sao vì backend cho xác nhận nhiều lần
  useEffect(() => {
    verifyEmail(token)
      .then(() => setDone(true))
      .catch((failure: unknown) => setError(getError(failure).message))
  }, [token])

  // Đang đăng nhập thì tải lại hồ sơ, để các trang khác biết email đã xác nhận
  useEffect(() => {
    if (done) void onVerified()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done])

  return (
    <AuthLayout
      title="VERIFY EMAIL"
      text={done ? 'Your email is verified. You can place orders now.' : error}
    >
      {!done && !error && <Loading small text="Checking your link..." />}
      {done && (
        <p className="switch">
          <Link to="/shop">START SHOPPING</Link>
        </p>
      )}
      {error && (
        <p className="switch">
          <Link to="/profile">GET A NEW LINK</Link>
        </p>
      )}
    </AuthLayout>
  )
}
