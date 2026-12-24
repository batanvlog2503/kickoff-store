// Các lần ngân hàng báo có tiền. REVIEW_REQUIRED là cần admin xem lại
import { getTransactions } from '../../../api/admin.ts'
import { useLoad } from '../../../hooks/useLoad.ts'
import { formatDate, formatPrice } from '../../../utils/format.ts'

export function PaymentsTab() {
  const { data: transactions, error } = useLoad(getTransactions)

  return (
    <section className="admin-panel">
      {error && <p className="field-error">{error}</p>}
      <table className="admin-table">
        <thead>
          <tr>
            <th>DATE</th>
            <th>AMOUNT</th>
            <th>CONTENT</th>
            <th>STATUS</th>
            <th>NOTE</th>
          </tr>
        </thead>
        <tbody>
          {transactions?.map((transaction) => (
            <tr key={transaction.id}>
              <td>{formatDate(transaction.createdAt)}</td>
              <td>{formatPrice(transaction.amount)}</td>
              <td>{transaction.content}</td>
              <td className={transaction.status === 'REVIEW_REQUIRED' ? 'bad' : 'good'}>
                {transaction.status}
              </td>
              <td>{transaction.note}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {transactions?.length === 0 && <p className="tab-note">No bank transfers yet.</p>}
    </section>
  )
}
