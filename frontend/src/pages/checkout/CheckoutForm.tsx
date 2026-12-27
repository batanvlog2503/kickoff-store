// Form thanh toán: chọn địa chỉ, cách trả tiền, ghi chú
import { useState } from 'react'
import type { FormEvent } from 'react'
import { createAddress, getAddresses } from '../../api/account.ts'
import type { AddressInput } from '../../api/account.ts'
import type { AppliedCoupon } from '../../api/coupons.ts'
import { getError } from '../../api/errors.ts'
import { createOrder } from '../../api/orders.ts'
import { AddressForm } from '../../components/common/AddressForm.tsx'
import { FormField } from '../../components/common/FormField.tsx'
import { Icon } from '../../components/common/Icon.tsx'
import { Loading } from '../../components/common/Loading.tsx'
import { Spinner } from '../../components/common/Spinner.tsx'
import { useLoad } from '../../hooks/useLoad.ts'
import type { Order, PaymentMethod } from '../../types/order.ts'
import { CouponForm } from './CouponForm.tsx'

const paymentOptions: { value: PaymentMethod; title: string; note: string }[] = [
  { value: 'COD', title: 'CASH ON DELIVERY', note: 'Pay when you receive it' },
  { value: 'BANK_TRANSFER', title: 'BANK TRANSFER', note: 'Scan a QR code after ordering' },
]

export function CheckoutForm({
  subtotal,
  canOrder,
  coupon,
  onCouponChange,
  onOrdered,
}: {
  subtotal: number
  canOrder: boolean // false khi chưa xác nhận email. Backend cũng chặn
  coupon: AppliedCoupon | null
  onCouponChange: (coupon: AppliedCoupon | null) => void
  onOrdered: (order: Order) => void
}) {
  const { data: addresses, error: loadError, reload } = useLoad(getAddresses)
  const [selectedId, setSelectedId] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)

  // Mã của lần đặt hàng này, tạo một lần khi mở trang và giữ nguyên khi bấm lại.
  // Đơn đã tạo nhưng mạng đứt trước khi trả lời: khách bấm lại sẽ nhận đúng đơn đó
  const [idempotencyKey] = useState(() => crypto.randomUUID())

  if (loadError) return <p className="field-error">{loadError}</p>
  if (!addresses) return <Loading small text="Loading your addresses..." />

  // Khách chưa bấm chọn thì dùng địa chỉ mặc định (backend xếp lên đầu)
  const addressId = selectedId || addresses[0]?.id || ''

  async function saveAddress(input: AddressInput) {
    const address = await createAddress(input)
    await reload()
    setSelectedId(address.id)
    setShowForm(false)
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()

    // Khóa nút để bấm hai lần không thành hai đơn
    setSending(true)
    setError('')
    try {
      onOrdered(await createOrder(addressId, paymentMethod, note, coupon?.code, idempotencyKey))
    } catch (failure) {
      setError(getError(failure).message)
      setSending(false)
    }
  }

  return (
    <div>
      <div className="form-area">
        <h2>1. DELIVERY</h2>
        {addresses.map((address) => (
          <label className="choice-row" key={address.id}>
            <input
              type="radio"
              name="address"
              checked={addressId === address.id}
              onChange={() => setSelectedId(address.id)}
            />
            <span>
              <b>
                {address.recipientName} · {address.phone}
              </b>
              {address.addressLine}, {address.ward}, {address.district}, {address.province}
            </span>
          </label>
        ))}
      </div>
      {showForm || addresses.length === 0 ? (
        <AddressForm onSave={saveAddress} />
      ) : (
        <button className="text-button" onClick={() => setShowForm(true)}>
          + USE ANOTHER ADDRESS
        </button>
      )}

      <CouponForm subtotal={subtotal} coupon={coupon} onChange={onCouponChange} />

      <form className="form-area" onSubmit={(event) => void handleSubmit(event)}>
        <h2>3. PAYMENT</h2>
        {paymentOptions.map((option) => (
          <label className="choice-row" key={option.value}>
            <input
              type="radio"
              name="payment"
              checked={paymentMethod === option.value}
              onChange={() => setPaymentMethod(option.value)}
            />
            <span>
              <b>{option.title}</b>
              {option.note}
            </span>
          </label>
        ))}

        <h2>4. NOTE</h2>
        <FormField
          placeholder="Note for the store (optional)"
          maxLength={500}
          value={note}
          onChange={setNote}
        />

        {error && <small className="field-error">{error}</small>}
        {!canOrder && (
          <small className="field-error">Verify your email first, then place the order.</small>
        )}
        <button className="btn red-btn" disabled={sending || !canOrder || addressId === ''}>
          {sending ? 'PLACING ORDER...' : 'PLACE ORDER'}{' '}
          {sending ? <Spinner /> : <Icon name="arrow" />}
        </button>
      </form>
    </div>
  )
}
