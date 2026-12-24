// Form tạo mã giảm giá
import { useState } from 'react'
import type { FormEvent } from 'react'
import { createCoupon } from '../../../api/coupons.ts'
import type { DiscountType } from '../../../api/coupons.ts'
import { getError } from '../../../api/errors.ts'
import { FormField } from '../../../components/common/FormField.tsx'

// Ô để trống thì trả về undefined, để không gửi trường đó cho backend
const toNumber = (text: string) => (text === '' ? undefined : Number(text))

export function NewCouponForm({ onCreated }: { onCreated: () => void }) {
  const [code, setCode] = useState('')
  const [discountType, setDiscountType] = useState<DiscountType>('PERCENT')
  const [value, setValue] = useState('')
  const [minSubtotal, setMinSubtotal] = useState('')
  const [usageLimit, setUsageLimit] = useState('')
  const [lastDay, setLastDay] = useState('')
  const [error, setError] = useState('')

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    try {
      await createCoupon({
        code,
        discountType,
        discountValue: Number(value),
        minSubtotal: toNumber(minSubtotal),
        usageLimit: toNumber(usageLimit),
        // Mã dùng được tới hết ngày đã chọn, theo giờ trên máy admin
        expiresAt: lastDay ? new Date(`${lastDay}T23:59:59`).toISOString() : undefined,
      })
      // Xong thì xóa trắng form
      for (const clear of [setCode, setValue, setMinSubtotal, setUsageLimit, setLastDay]) clear('')
      setError('')
      onCreated()
    } catch (failure) {
      setError(getError(failure).message)
    }
  }

  return (
    <form className="form-area admin-form" onSubmit={(event) => void handleSubmit(event)}>
      <h2>NEW DISCOUNT CODE</h2>
      <FormField placeholder="Code, e.g. SALE10" maxLength={30} value={code} onChange={setCode} />
      <select
        aria-label="Discount type"
        value={discountType}
        onChange={(event) => setDiscountType(event.target.value as DiscountType)}
      >
        <option value="PERCENT">Percent (%)</option>
        <option value="FIXED">Fixed amount (VND)</option>
      </select>
      <FormField
        type="number"
        placeholder={discountType === 'PERCENT' ? 'Percent off, 1 to 90' : 'Amount off (VND)'}
        value={value}
        onChange={setValue}
      />
      <FormField
        type="number"
        placeholder={
          discountType === 'PERCENT' ? 'Minimum order (optional)' : 'Minimum order, above the discount'
        }
        value={minSubtotal}
        onChange={setMinSubtotal}
      />
      <FormField
        type="number"
        placeholder="How many times it can be used (optional)"
        value={usageLimit}
        onChange={setUsageLimit}
      />
      <label className="date-field">
        Last day (optional)
        <input type="date" value={lastDay} onChange={(event) => setLastDay(event.target.value)} />
      </label>
      {error && <small className="field-error">{error}</small>}
      <button className="btn dark">CREATE CODE</button>
    </form>
  )
}
