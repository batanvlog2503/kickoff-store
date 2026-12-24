// Hai ô nhập tên và số in lên áo (không bắt buộc)
import type { ChangeEvent } from 'react'

export function CustomPrintFields({
  name,
  number,
  onNameChange,
  onNumberChange,
}: {
  name: string
  number: string
  onNameChange: (name: string) => void
  onNumberChange: (number: string) => void
}) {
  // Tên in trên áo luôn viết hoa
  function handleNameChange(event: ChangeEvent<HTMLInputElement>) {
    onNameChange(event.target.value.toUpperCase())
  }

  // \D là mọi ký tự không phải chữ số. Thay bằng '' để ô này chỉ còn số
  function handleNumberChange(event: ChangeEvent<HTMLInputElement>) {
    onNumberChange(event.target.value.replace(/\D/g, ''))
  }

  return (
    <>
      <label className="custom-field">
        <span>
          PLAYER NAME <small>OPTIONAL</small>
        </span>
        <input placeholder="e.g. SAKA" maxLength={12} value={name} onChange={handleNameChange} />
      </label>
      <label className="custom-field">
        <span>
          NUMBER <small>OPTIONAL</small>
        </span>
        <input placeholder="e.g. 7" maxLength={2} value={number} onChange={handleNumberChange} />
      </label>
    </>
  )
}
