// Trang quản trị: menu bên trái, nội dung của từng mục nằm trong thư mục tabs
import { useState } from 'react'
import { Icon } from '../../components/common/Icon.tsx'
import type { User } from '../../types/user.ts'
import { CouponsTab } from './tabs/CouponsTab.tsx'
import { CustomersTab } from './tabs/CustomersTab.tsx'
import { OrdersTab } from './tabs/OrdersTab.tsx'
import { OverviewTab } from './tabs/OverviewTab.tsx'
import { PaymentsTab } from './tabs/PaymentsTab.tsx'
import { ProductsTab } from './tabs/ProductsTab.tsx'

const tabs = [
  { icon: 'chart', label: 'Overview', title: 'STORE OVERVIEW' },
  { icon: 'box', label: 'Products', title: 'PRODUCTS' },
  { icon: 'bag', label: 'Orders', title: 'ORDERS' },
  { icon: 'heart', label: 'Discounts', title: 'DISCOUNT CODES' },
  { icon: 'user', label: 'Customers', title: 'CUSTOMERS' },
  { icon: 'check', label: 'Payments', title: 'BANK TRANSFERS' },
]

export function DashboardPage({
  user,
  goHome,
  onCatalogChange,
}: {
  user: User
  goHome: () => void
  onCatalogChange: () => Promise<void> // tải lại sản phẩm của cửa hàng sau khi admin sửa
}) {
  const [tab, setTab] = useState(tabs[0])
  const today = new Date().toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })

  return (
    <main className="admin-page">
      <aside className="admin-nav">
        <div>
          <button className="logo light" aria-label="Back to store" onClick={goHome}>
            <i>K</i>
            <span>
              KICKOFF
              <br />
              ADMIN
            </span>
          </button>
        </div>
        {tabs.map((item) => (
          <button
            key={item.label}
            className={tab.label === item.label ? 'active' : ''}
            onClick={() => setTab(item)}
          >
            <Icon name={item.icon} />
            {item.label}
          </button>
        ))}
      </aside>
      <div className="dashboard">
        <header>
          <div>
            <span>{today.toUpperCase()}</span>
            <h1>{tab.title}</h1>
          </div>
          <div className="admin-user">{user.fullName.slice(0, 2).toUpperCase()}</div>
        </header>
        {tab.label === 'Overview' && <OverviewTab />}
        {tab.label === 'Products' && <ProductsTab onCatalogChange={onCatalogChange} />}
        {tab.label === 'Orders' && <OrdersTab />}
        {tab.label === 'Discounts' && <CouponsTab />}
        {tab.label === 'Customers' && <CustomersTab />}
        {tab.label === 'Payments' && <PaymentsTab />}
      </div>
    </main>
  )
}
