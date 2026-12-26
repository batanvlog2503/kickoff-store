// Trang quản trị: menu bên trái, nội dung của từng mục nằm trong thư mục tabs
import { useSearchParams } from 'react-router'
import type { User } from '../../types/user.ts'
import { AdminNav } from './AdminNav.tsx'
import { adminTabs } from './adminTabs.ts'
import { CouponsTab } from './tabs/CouponsTab.tsx'
import { CustomersTab } from './tabs/CustomersTab.tsx'
import { OrdersTab } from './tabs/OrdersTab.tsx'
import { OverviewTab } from './tabs/OverviewTab.tsx'
import { PaymentsTab } from './tabs/PaymentsTab.tsx'
import { ProductsTab } from './tabs/ProductsTab.tsx'

export function DashboardPage({
  user,
  goHome,
  signOut,
  onCatalogChange,
}: {
  user: User
  goHome: () => void
  signOut: () => void
  onCatalogChange: () => Promise<void> // tải lại sản phẩm của cửa hàng sau khi admin sửa
}) {
  // Mục đang mở nằm trên URL, nên F5 vẫn ở đúng mục đó
  const [searchParams, setSearchParams] = useSearchParams()
  const tabId = searchParams.get('tab')
  const tab = adminTabs.find((item) => item.id === tabId) ?? adminTabs[0]

  function openTab(id: string) {
    setSearchParams({ tab: id })
  }

  return (
    <main className="admin-page">
      <AdminNav currentTab={tab.id} openTab={openTab} goHome={goHome} signOut={signOut} />

      <div className="dashboard">
        <header>
          <h1>{tab.title}</h1>
          <div className="admin-account">
            <b>{user.fullName}</b>
            <small>{user.email}</small>
          </div>
        </header>

        {tab.id === 'overview' && <OverviewTab openOrders={() => openTab('orders')} />}
        {tab.id === 'products' && <ProductsTab onCatalogChange={onCatalogChange} />}
        {tab.id === 'orders' && <OrdersTab />}
        {tab.id === 'discounts' && <CouponsTab />}
        {tab.id === 'customers' && <CustomersTab />}
        {tab.id === 'payments' && <PaymentsTab />}
      </div>
    </main>
  )
}
