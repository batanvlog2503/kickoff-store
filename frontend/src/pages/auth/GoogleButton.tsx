// Nút đăng nhập bằng Google, do chính Google vẽ
import { useEffect, useRef, useState } from 'react'
import { GOOGLE_CLIENT_ID } from '../../config/env.ts'
import { loadGoogle } from '../../utils/googleScript.ts'

export function GoogleButton({
  register,
  onSuccess,
}: {
  register: boolean // true: chữ "Sign up", false: chữ "Sign in"
  onSuccess: (credential: string) => void // credential là mã để backend hỏi lại Google
}) {
  // Ô trống trên trang, Google sẽ vẽ nút vào đây
  const boxRef = useRef<HTMLDivElement>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let closed = false // đã rời trang trước khi tải xong thì không vẽ nữa

    async function showButton() {
      try {
        // Bước 1: tải thư viện của Google
        const google = await loadGoogle()
        const box = boxRef.current
        if (closed || !box) return

        // Bước 2: cho Google biết đây là web nào, đăng nhập xong thì gọi hàm nào
        google.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (result) => onSuccess(result.credential),
        })

        // Bước 3: vẽ nút. Google cho rộng tối đa 400px
        box.replaceChildren()
        google.renderButton(box, {
          text: register ? 'signup_with' : 'signin_with',
          size: 'large',
          width: Math.min(box.offsetWidth, 400),
          locale: 'en',
        })
      } catch {
        if (!closed) setFailed(true)
      }
    }
    void showButton()

    return () => {
      closed = true
    }
    // onSuccess là hàm mới ở mỗi lần render, chỉ cần vẽ lại khi đổi đăng nhập / đăng ký
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [register])

  // Chưa cài Client ID thì không hiện gì
  if (GOOGLE_CLIENT_ID === '') return null

  return (
    <>
      <div className="or">
        <i />
        OR
        <i />
      </div>
      <div className="google-button" ref={boxRef} />
      {failed && <p className="auth-message">Google sign-in is not available right now.</p>}
    </>
  )
}
