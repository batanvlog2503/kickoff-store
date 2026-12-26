// Danh sách tài khoản, có ô tìm kiếm
import { useState } from 'react'
import { getUsers } from '../../../api/admin.ts'
import { useLoad } from '../../../hooks/useLoad.ts'
import { formatDate } from '../../../utils/format.ts'
import { StatusBadge } from '../common/StatusBadge.tsx'

export function CustomersTab() {
  const { data: users, error } = useLoad(getUsers)
  const [keyword, setKeyword] = useState('')

  // Backend trả về tất cả nên lọc ngay trên trình duyệt
  const search = keyword.trim().toLowerCase()
  const shownUsers = (users ?? []).filter((user) => {
    const text = `${user.fullName} ${user.email} ${user.phone ?? ''}`.toLowerCase()
    return text.includes(search)
  })

  return (
    <section className="admin-panel">
      <div className="admin-actions">
        <input
          className="admin-search"
          placeholder="Search name, email or phone"
          aria-label="Search customers"
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
        />
        <span className="count-note">{shownUsers.length} accounts</span>
      </div>
      {error && <p className="admin-error">{error}</p>}

      <div className="table-scroll">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Role</th>
              <th>Joined</th>
            </tr>
          </thead>
          <tbody>
            {shownUsers.map((user) => (
              <tr key={user.id}>
                <td>
                  <b>{user.fullName}</b>
                </td>
                <td>{user.email}</td>
                <td>{user.phone ?? '—'}</td>
                <td>
                  <StatusBadge status={user.role} />
                </td>
                <td>{formatDate(user.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {users && shownUsers.length === 0 && <p className="tab-note">No customers found.</p>}
    </section>
  )
}
