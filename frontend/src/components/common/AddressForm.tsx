// Form thêm địa chỉ, dùng ở hồ sơ và trang thanh toán
import { useState } from 'react'
import type { FormEvent } from 'react'
import type { AddressInput } from '../../api/account.ts'
import { getError } from '../../api/errors.ts'
import { isEmpty } from '../../utils/validate.ts'
import { FormField } from './FormField.tsx'

const emptyAddress: AddressInput = {
  recipientName: '',
  phone: '',
  addressLine: '',
  ward: '',
  district: '',
  province: '',
}

export function AddressForm({ onSave }: { onSave: (address: AddressInput) => Promise<void> }) {
  const [form, setForm] = useState(emptyAddress)
  const [error, setError] = useState('')

  function updateField(field: keyof AddressInput, value: string) {
    setForm({ ...form, [field]: value })
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()

    if (Object.values(form).some(isEmpty)) {
      setError('Please fill in every field.')
      return
    }
    if (!/^[0-9+\s-]{8,30}$/.test(form.phone)) {
      setError('Enter a valid phone number.')
      return
    }

    try {
      await onSave(form)
    } catch (failure) {
      setError(getError(failure).message)
    }
  }

  return (
    <form className="form-area" onSubmit={(event) => void handleSubmit(event)} noValidate>
      <h2>NEW ADDRESS</h2>
      <div className="two">
        <FormField
          placeholder="Recipient name"
          autoComplete="name"
          value={form.recipientName}
          onChange={(value) => updateField('recipientName', value)}
        />
        <FormField
          type="tel"
          placeholder="Phone number"
          autoComplete="tel"
          value={form.phone}
          onChange={(value) => updateField('phone', value)}
        />
      </div>
      <FormField
        placeholder="House number, street"
        autoComplete="street-address"
        value={form.addressLine}
        onChange={(value) => updateField('addressLine', value)}
      />
      <div className="two">
        <FormField
          placeholder="Ward"
          value={form.ward}
          onChange={(value) => updateField('ward', value)}
        />
        <FormField
          placeholder="District"
          value={form.district}
          onChange={(value) => updateField('district', value)}
        />
      </div>
      <FormField
        placeholder="Province / City"
        value={form.province}
        onChange={(value) => updateField('province', value)}
      />
      {error && <small className="field-error">{error}</small>}
      <button className="btn dark">SAVE ADDRESS</button>
    </form>
  )
}
