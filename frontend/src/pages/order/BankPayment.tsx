// Mã QR để chuyển khoản, tự kiểm tra xem tiền đã vào chưa
import { useEffect } from 'react'
import { getBankPayment } from '../../api/orders.ts'
import { useLoad } from '../../hooks/useLoad.ts'
import { formatPrice } from '../../utils/format.ts'

const CHECK_EVERY = 5000 // 5 giây

export function BankPayment({ orderId, checkPaid }: { orderId: string; checkPaid: () => void }) {
  const { data, error } = useLoad(() => getBankPayment(orderId), orderId)

  // Trang không tự biết khi nào tiền vào, nên cứ 5 giây hỏi backend một lần.
  // Đơn thành PAID thì component này biến mất và việc hỏi dừng lại
  useEffect(() => {
    const timer = setInterval(checkPaid, CHECK_EVERY)
    return () => clearInterval(timer)
  }, [checkPaid])

  if (error) return <p className="field-error">{error}</p>
  if (!data) return <p className="tab-note">Loading payment details...</p>

  return (
    <section className="bank-payment">
      <img src={data.qrUrl} alt="QR code for bank transfer" />
      <div>
        <h2>PAY BY BANK TRANSFER</h2>
        <p>
          {data.bankName} · {data.accountNumber}
        </p>
        <p>
          Amount: <b>{formatPrice(data.amount)}</b>
        </p>
        <p>
          Transfer content: <b>{data.paymentCode}</b>
        </p>
        <small>Keep the content and amount exactly as shown. This page updates by itself.</small>
      </div>
    </section>
  )
}
