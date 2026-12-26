// Các lần ngân hàng báo có tiền. REVIEW_REQUIRED là cần admin xem lại
import { getTransactions } from '../../../api/admin.ts'
import { useLoad } from '../../../hooks/useLoad.ts'
import { formatDate, formatPrice } from '../../../utils/format.ts'
import { StatusBadge } from '../common/StatusBadge.tsx'

export function PaymentsTab() {
  const { data: transactions, error } = useLoad(getTransactions)

  return (
    <section className="admin-panel">
      {error && <p className="admin-error">{error}</p>}
      <div className="table-scroll">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Amount</th>
              <th>Content</th>
              <th>Status</th>
              <th>Note</th>
            </tr>
          </thead>
          <tbody>
            {transactions?.map((transaction) => (
              <tr key={transaction.id}>
                <td>{formatDate(transaction.createdAt)}</td>
                <td>
                  <b>{formatPrice(transaction.amount)}</b>
                </td>
                <td>{transaction.content}</td>
                <td>
                  <StatusBadge status={transaction.status} />
                </td>
                <td>{transaction.note || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {transactions?.length === 0 && <p className="tab-note">No bank transfers yet.</p>}
    </section>
  )
}
