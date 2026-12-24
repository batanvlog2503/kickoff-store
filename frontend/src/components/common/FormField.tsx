// Ô nhập kèm dòng báo lỗi bên dưới
export function FormField({
  placeholder,
  value,
  onChange,
  error,
  type = 'text',
  maxLength,
  autoComplete,
}: {
  placeholder: string
  value: string
  onChange: (value: string) => void
  error?: string // không có lỗi thì undefined
  type?: string
  maxLength?: number
  autoComplete?: string
}) {
  return (
    <div className="field">
      <input
        type={type}
        placeholder={placeholder}
        aria-label={placeholder}
        aria-invalid={error !== undefined}
        value={value}
        maxLength={maxLength}
        autoComplete={autoComplete}
        onChange={(event) => onChange(event.target.value)}
      />
      {error && <small className="field-error">{error}</small>}
    </div>
  )
}
