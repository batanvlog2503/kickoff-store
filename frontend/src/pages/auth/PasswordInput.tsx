// Ô mật khẩu có nút SHOW / HIDE để xem lại chữ đã gõ
import { useState } from 'react'

export function PasswordInput({
  id,
  value,
  onChange,
  autoComplete,
}: {
  id: string
  value: string
  onChange: (value: string) => void
  autoComplete?: string
}) {
  const [visible, setVisible] = useState(false)

  function toggleVisible() {
    setVisible(!visible)
  }

  return (
    <div className="password-input">
      <input
        id={id}
        type={visible ? 'text' : 'password'}
        value={value}
        autoComplete={autoComplete}
        onChange={(event) => onChange(event.target.value)}
      />
      {/* type="button" để bấm vào không gửi form */}
      <button type="button" onClick={toggleVisible}>
        {visible ? 'HIDE' : 'SHOW'}
      </button>
    </div>
  )
}
