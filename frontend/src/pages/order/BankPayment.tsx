// Mã QR để chuyển khoản, tự kiểm tra xem tiền đã vào chưa
import { useEffect } from 'react'
import { getBankPayment } from '../../api/orders.ts'
import { Loading } from '../../components/common/Loading.tsx'
import { useLoad } from '../../hooks/useLoad.ts'
import { formatDateTime, formatPrice } from '../../utils/format.ts'

const CHECK_EVERY = 5000 // 5 giây

export function BankPayment({ orderId, checkPaid }: { orderId: string; checkPaid: () => void }) {
  const { data, error } = useLoad(() => getBankPayment(orderId), orderId)

  // Trang không tự biết khi nào tiền vào, nên cứ 5 giây hỏi backend một lần.
  // Đơn thành PAID thì component này biến mất và việc hỏi dừng lại
  useEffect(() => {
    async function check() {
      try {
        await getBankPayment(orderId) // Bước 1: nhắc backend hỏi SePay
      } catch {
        // mất mạng một lúc thì bỏ qua, 5 giây sau hỏi lại
      }
      checkPaid() // Bước 2: tải lại đơn xem đã PAID chưa
    }

    const timer = setInterval(() => void check(), CHECK_EVERY)
    return () => clearInterval(timer)
  }, [orderId, checkPaid])

  if (error) return <p className="field-error">{error}</p>
  if (!data) return <Loading small text="Loading payment details..." />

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
        <p>
          Pay before: <b>{formatDateTime(data.payBefore)}</b>
        </p>
        <Loading small text="Waiting for your transfer..." />
        <small>
          Keep the content and amount exactly as shown. This page updates by itself. Unpaid orders
          are cancelled after this time.
        </small>
      </div>
    </section>
  )
}
