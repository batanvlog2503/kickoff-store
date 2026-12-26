// Form tạo mã giảm giá
import { useState } from 'react'
import type { FormEvent } from 'react'
import { createCoupon } from '../../../api/coupons.ts'
import type { DiscountType } from '../../../api/coupons.ts'
import { getError } from '../../../api/errors.ts'
import { AdminField } from '../common/AdminField.tsx'

// Ô để trống thì trả về undefined, để không gửi trường đó cho backend
function toNumber(text: string) {
  if (text === '') return undefined
  return Number(text)
}

// Mã dùng được tới hết ngày đã chọn, theo giờ trên máy admin
function toEndOfDay(day: string) {
  if (day === '') return undefined
  return new Date(`${day}T23:59:59`).toISOString()
}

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
        expiresAt: toEndOfDay(lastDay),
      })
      onCreated()
    } catch (failure) {
      setError(getError(failure).message)
    }
  }

  return (
    <form className="admin-form" onSubmit={(event) => void handleSubmit(event)}>
      <AdminField label="Code">
        <input
          placeholder="SALE10"
          maxLength={30}
          value={code}
          onChange={(event) => setCode(event.target.value)}
        />
      </AdminField>
      <AdminField label="Discount type">
        <select
          value={discountType}
          onChange={(event) => setDiscountType(event.target.value as DiscountType)}
        >
          <option value="PERCENT">Percent (%)</option>
          <option value="FIXED">Fixed amount (VND)</option>
        </select>
      </AdminField>
      <AdminField label={discountType === 'PERCENT' ? 'Percent off (1 to 90)' : 'Amount off (VND)'}>
        <input type="number" value={value} onChange={(event) => setValue(event.target.value)} />
      </AdminField>
      {/* Giảm số tiền cố định thì backend bắt buộc có đơn tối thiểu, lớn hơn số tiền giảm */}
      <AdminField
        label={
          discountType === 'PERCENT' ? 'Minimum order (optional)' : 'Minimum order, above the discount'
        }
      >
        <input
          type="number"
          value={minSubtotal}
          onChange={(event) => setMinSubtotal(event.target.value)}
        />
      </AdminField>
      <AdminField label="Number of uses (optional)">
        <input
          type="number"
          value={usageLimit}
          onChange={(event) => setUsageLimit(event.target.value)}
        />
      </AdminField>
      <AdminField label="Last day (optional)">
        <input type="date" value={lastDay} onChange={(event) => setLastDay(event.target.value)} />
      </AdminField>
      {error && <p className="admin-error">{error}</p>}
      <button className="admin-btn">CREATE CODE</button>
    </form>
  )
}
