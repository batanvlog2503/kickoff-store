// Tổng quan: số liệu, đơn chờ xác nhận, biểu đồ doanh thu, áo bán chạy
import { getDashboard } from '../../../api/admin.ts'
import { Loading } from '../../../components/common/Loading.tsx'
import { useLoad } from '../../../hooks/useLoad.ts'
import { formatPrice } from '../../../utils/format.ts'
import { MetricCard } from '../overview/MetricCard.tsx'
import { PendingOrders } from '../overview/PendingOrders.tsx'
import { RevenueChart } from '../overview/RevenueChart.tsx'
import { TopProducts } from '../overview/TopProducts.tsx'

export function OverviewTab({ openOrders }: { openOrders: () => void }) {
  const { data, error } = useLoad(getDashboard)

  if (error) return <p className="admin-error">{error}</p>
  if (!data) return <Loading small text="Loading..." />

  return (
    <>
      <div className="metrics">
        <MetricCard label="Total revenue" value={formatPrice(data.totalRevenue)} note="Paid orders" />
        <MetricCard label="Orders" value={String(data.orderCount)} note="Not cancelled" />
        <MetricCard
          label="Average order"
          value={formatPrice(data.averageOrder)}
          note="Not cancelled"
        />
        <MetricCard
          label="Low stock"
          value={String(data.lowStockCount)}
          note="Sizes with 5 or fewer left"
          warning
        />
      </div>
      <PendingOrders openOrders={openOrders} />
      <div className="admin-grid">
        <RevenueChart last14Days={data.last14Days} />
        <TopProducts products={data.topProducts} />
      </div>
    </>
  )
}
