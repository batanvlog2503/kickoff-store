// Hồ sơ: menu bên trái, nội dung của từng mục nằm trong thư mục tabs
import { useState } from 'react'
import { getMyOrders } from '../../api/orders.ts'
import { Icon } from '../../components/common/Icon.tsx'
import { useLoad } from '../../hooks/useLoad.ts'
import type { Product } from '../../types/product.ts'
import type { User } from '../../types/user.ts'
import { AddressesTab } from './tabs/AddressesTab.tsx'
import { OrdersTab } from './tabs/OrdersTab.tsx'
import { OverviewTab } from './tabs/OverviewTab.tsx'
import { SavedItemsTab } from './tabs/SavedItemsTab.tsx'
import { SettingsTab } from './tabs/SettingsTab.tsx'

const tabs = ['OVERVIEW', 'ORDERS', 'SAVED ITEMS', 'ADDRESSES', 'ACCOUNT SETTINGS']

// "Phạm Thanh Tân" -> "PT": chữ đầu của họ và của tên
function getInitials(fullName: string) {
  const words = fullName.trim().split(/\s+/)
  const first = words[0][0]
  const last = words.length > 1 ? words[words.length - 1][0] : ''
  return (first + last).toUpperCase()
}

export function ProfilePage({
  user,
  saveUser,
  signOut,
  products,
  wishlist,
  toggleWish,
  openProduct,
}: {
  user: User
  saveUser: (user: User) => void
  signOut: () => void
  products: Product[]
  wishlist: string[]
  toggleWish: (id: string) => void
  openProduct: (product: Product) => void
}) {
  const [tab, setTab] = useState('OVERVIEW')
  const { data: orders, error } = useLoad(getMyOrders)
  const orderList = orders?.items ?? []

  return (
    <main className="profile-page">
      <aside>
        <div className="avatar">{getInitials(user.fullName)}</div>
        <h2>{user.fullName.toUpperCase()}</h2>
        <p>Member since {new Date(user.createdAt).getFullYear()}</p>
        {tabs.map((name) => (
          <button key={name} className={tab === name ? 'active' : ''} onClick={() => setTab(name)}>
            {name}
            <Icon name="arrow" size={16} />
          </button>
        ))}
        <button className="signout" onClick={signOut}>
          SIGN OUT
        </button>
      </aside>
      <div className="profile-main">
        {error && <p className="field-error">{error}</p>}
        {tab === 'OVERVIEW' && (
          <OverviewTab
            user={user}
            orders={orderList}
            wishCount={wishlist.length}
            viewAllOrders={() => setTab('ORDERS')}
          />
        )}
        {tab === 'ORDERS' && <OrdersTab orders={orderList} />}
        {tab === 'SAVED ITEMS' && (
          <SavedItemsTab
            products={products}
            wishlist={wishlist}
            openProduct={openProduct}
            toggleWish={toggleWish}
          />
        )}
        {tab === 'ADDRESSES' && <AddressesTab />}
        {tab === 'ACCOUNT SETTINGS' && <SettingsTab user={user} saveUser={saveUser} />}
      </div>
    </main>
  )
}
