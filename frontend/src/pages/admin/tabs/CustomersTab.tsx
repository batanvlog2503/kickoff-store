import { getUsers } from '../../../api/admin.ts'
import { useLoad } from '../../../hooks/useLoad.ts'
import { formatDate } from '../../../utils/format.ts'

export function CustomersTab() {
  const { data: users, error } = useLoad(getUsers)

  return (
    <section className="admin-panel">
      {error && <p className="field-error">{error}</p>}
      <table className="admin-table">
        <thead>
          <tr>
            <th>NAME</th>
            <th>EMAIL</th>
            <th>PHONE</th>
            <th>ROLE</th>
            <th>JOINED</th>
          </tr>
        </thead>
        <tbody>
          {users?.map((user) => (
            <tr key={user.id}>
              <td>{user.fullName}</td>
              <td>{user.email}</td>
              <td>{user.phone}</td>
              <td>{user.role}</td>
              <td>{formatDate(user.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}
