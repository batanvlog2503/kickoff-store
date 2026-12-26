// Menu bên trái của trang quản trị
import { Icon } from '../../components/common/Icon.tsx'
import { adminTabs } from './adminTabs.ts'

export function AdminNav({
  currentTab,
  openTab,
  goHome,
  signOut,
}: {
  currentTab: string // id của mục đang mở
  openTab: (id: string) => void
  goHome: () => void
  signOut: () => void
}) {
  return (
    <aside className="admin-nav">
      <button className="logo light" aria-label="Back to store" onClick={goHome}>
        <i>K</i>
        <span>
          KICKOFF
          <br />
          ADMIN
        </span>
      </button>

      <nav>
        {adminTabs.map((tab) => (
          <button
            key={tab.id}
            className={tab.id === currentTab ? 'active' : ''}
            onClick={() => openTab(tab.id)}
          >
            <Icon name={tab.icon} size={19} />
            {tab.label}
          </button>
        ))}
      </nav>

      <div className="admin-nav-end">
        <button onClick={goHome}>
          <Icon name="left" size={19} />
          View store
        </button>
        <button onClick={signOut}>
          <Icon name="close" size={19} />
          Sign out
        </button>
      </div>
    </aside>
  )
}
