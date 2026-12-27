// Hồ sơ: menu bên trái (ProfileMenu.tsx), nội dung của từng mục nằm trong thư mục tabs
import { useState } from 'react'
import { getMyOrders } from '../../api/orders.ts'
import { Loading } from '../../components/common/Loading.tsx'
import { VerifyEmailNotice } from '../../components/common/VerifyEmailNotice.tsx'
import { useLoad } from '../../hooks/useLoad.ts'
import type { Product } from '../../types/product.ts'
import type { User } from '../../types/user.ts'
import { ProfileMenu } from './ProfileMenu.tsx'
import { AddressesTab } from './tabs/AddressesTab.tsx'
import { OrdersTab } from './tabs/OrdersTab.tsx'
import { OverviewTab } from './tabs/OverviewTab.tsx'
import { SavedItemsTab } from './tabs/SavedItemsTab.tsx'
import { SettingsTab } from './tabs/SettingsTab.tsx'

export function ProfilePage({
  user,
  saveUser,
  reloadUser,
  signOut,
  products,
  wishlist,
  toggleWish,
  openProduct,
}: {
  user: User
  saveUser: (user: User) => void
  reloadUser: () => Promise<void>
  signOut: () => void
  products: Product[]
  wishlist: string[]
  toggleWish: (id: string) => void
  openProduct: (product: Product) => void
}) {
  const [tab, setTab] = useState('OVERVIEW')
  const { data: orders, error } = useLoad(getMyOrders)
  const orderList = orders?.items ?? []
  const needOrders = tab === 'OVERVIEW' || tab === 'ORDERS'

  return (
    <main className="profile-page">
      <ProfileMenu user={user} tab={tab} setTab={setTab} signOut={signOut} />
      <div className="profile-main">
        {!user.emailVerified && <VerifyEmailNotice email={user.email} onCheck={reloadUser} />}
        {error && <p className="field-error">{error}</p>}
        {/* Chưa tải xong đơn thì đừng vội báo "chưa có đơn nào" */}
        {needOrders && !orders && !error && <Loading small text="Loading your orders..." />}
        {tab === 'OVERVIEW' && (orders || error) && (
          <OverviewTab
            user={user}
            orders={orderList}
            wishCount={wishlist.length}
            viewAllOrders={() => setTab('ORDERS')}
          />
        )}
        {tab === 'ORDERS' && orders && <OrdersTab orders={orderList} />}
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
