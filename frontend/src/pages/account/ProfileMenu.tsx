// Menu bên trái trang hồ sơ: ảnh chữ cái, tên, các mục và nút đăng xuất
import { Icon } from '../../components/common/Icon.tsx'
import type { User } from '../../types/user.ts'

// Thêm mục mới: thêm một dòng ở đây, rồi thêm nội dung của mục đó trong ProfilePage
const items = [
  { name: 'OVERVIEW', icon: 'user' },
  { name: 'ORDERS', icon: 'box' },
  { name: 'SAVED ITEMS', icon: 'heart' },
  { name: 'ADDRESSES', icon: 'pin' },
  { name: 'ACCOUNT SETTINGS', icon: 'settings' },
]

// "Phạm Thanh Tân" -> "PT": chữ đầu của họ và của tên
function getInitials(fullName: string) {
  const words = fullName.trim().split(/\s+/)
  const first = words[0][0]
  const last = words.length > 1 ? words[words.length - 1][0] : ''
  return (first + last).toUpperCase()
}

export function ProfileMenu({
  user,
  tab,
  setTab,
  signOut,
}: {
  user: User
  tab: string // mục đang mở
  setTab: (name: string) => void
  signOut: () => void
}) {
  return (
    <aside>
      <div className="profile-menu">
        <div className="profile-user">
          <div className="avatar">{getInitials(user.fullName)}</div>
          <h2>{user.fullName.toUpperCase()}</h2>
          <p>Member since {new Date(user.createdAt).getFullYear()}</p>
        </div>

        <ul>
          {items.map((item) => (
            <li key={item.name}>
              <button
                className={tab === item.name ? 'active' : ''}
                aria-current={tab === item.name ? 'page' : undefined}
                onClick={() => setTab(item.name)}
              >
                <Icon name={item.icon} size={18} />
                <span>{item.name}</span>
                <Icon name="arrow" size={16} />
              </button>
            </li>
          ))}
        </ul>

        <button className="signout" onClick={signOut}>
          <Icon name="logout" size={18} />
          <span>SIGN OUT</span>
        </button>
      </div>
    </aside>
  )
}
