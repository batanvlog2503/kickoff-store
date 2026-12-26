// Ô nhập của các trang đăng nhập: nhãn ở trên, ô có khung, lời nhắn ở dưới
import { PasswordInput } from './PasswordInput.tsx'

export function AuthField({
  id,
  label,
  type = 'text',
  value,
  onChange,
  error,
  hint,
  autoComplete,
}: {
  id: string // nối nhãn với ô: bấm vào nhãn là con trỏ nhảy vào ô
  label: string
  type?: string
  value: string
  onChange: (value: string) => void
  error?: string // không có lỗi thì undefined
  hint?: string // gợi ý cách điền
  autoComplete?: string
}) {
  return (
    <div className={error ? 'auth-field invalid' : 'auth-field'}>
      <label htmlFor={id}>{label}</label>

      {type === 'password' ? (
        <PasswordInput id={id} value={value} onChange={onChange} autoComplete={autoComplete} />
      ) : (
        <input
          id={id}
          type={type}
          value={value}
          autoComplete={autoComplete}
          onChange={(event) => onChange(event.target.value)}
        />
      )}

      {/* Có lỗi thì hiện lỗi, không thì hiện gợi ý */}
      {error && <small role="alert">{error}</small>}
      {!error && hint && <small>{hint}</small>}
    </div>
  )
}
