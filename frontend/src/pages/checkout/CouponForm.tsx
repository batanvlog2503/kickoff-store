// Ô nhập mã giảm giá, bên dưới là các mã đang có
import { useState } from 'react'
import type { FormEvent } from 'react'
import { checkCoupon } from '../../api/coupons.ts'
import type { AppliedCoupon } from '../../api/coupons.ts'
import { getError } from '../../api/errors.ts'
import { FormField } from '../../components/common/FormField.tsx'
import { formatPrice } from '../../utils/format.ts'
import { CouponList } from './CouponList.tsx'

export function CouponForm({
  subtotal,
  coupon,
  onChange,
}: {
  subtotal: number
  coupon: AppliedCoupon | null // null là chưa dùng mã
  onChange: (coupon: AppliedCoupon | null) => void
}) {
  const [code, setCode] = useState('')
  const [error, setError] = useState<string>()

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (code.trim()) void applyCode(code)
  }

  // Dùng chung cho mã khách tự gõ và mã bấm từ danh sách
  async function applyCode(newCode: string) {
    try {
      onChange(await checkCoupon(newCode, subtotal))
      setError(undefined)
    } catch (failure) {
      setError(getError(failure).message)
    }
  }

  return (
    <form className="form-area" onSubmit={handleSubmit}>
      <h2>2. DISCOUNT CODE</h2>
      {coupon ? (
        <p className="coupon-applied">
          <b>{coupon.code}</b> −{formatPrice(coupon.discountAmount)}{' '}
          <button type="button" className="text-button" onClick={() => onChange(null)}>
            REMOVE
          </button>
        </p>
      ) : (
        <>
          <div className="coupon-row">
            <FormField
              placeholder="Discount code (optional)"
              maxLength={30}
              value={code}
              onChange={setCode}
              error={error}
            />
            <button className="btn dark">APPLY</button>
          </div>
          <CouponList subtotal={subtotal} onPick={(picked) => void applyCode(picked)} />
        </>
      )}
    </form>
  )
}
