import { useState } from 'react'
import { getDashboard } from '../../../api/admin.ts'
import { useLoad } from '../../../hooks/useLoad.ts'
import { formatPrice } from '../../../utils/format.ts'

export function OverviewTab() {
  const { data, error } = useLoad(getDashboard)
  const [showLastWeek, setShowLastWeek] = useState(false)

  if (!data) return <p className="tab-note">{error || 'Loading...'}</p>

  // Backend trả 14 ngày, cũ trước mới sau: 7 ngày đầu là tuần trước
  const days = showLastWeek ? data.last14Days.slice(0, 7) : data.last14Days.slice(7)
  // Ngày cao nhất chiếm 100% chiều cao. Math.max(..., 1) để không chia cho 0
  const highest = Math.max(...days.map((day) => day.revenue), 1)

  return (
    <>
      <div className="metrics">
        <div>
          <span>TOTAL REVENUE</span>
          <b>{formatPrice(data.totalRevenue)}</b>
          <small>PAID ORDERS</small>
        </div>
        <div>
          <span>ORDERS</span>
          <b>{data.orderCount}</b>
          <small>NOT CANCELLED</small>
        </div>
        <div>
          <span>AVERAGE ORDER</span>
          <b>{formatPrice(data.averageOrder)}</b>
          <small>NOT CANCELLED</small>
        </div>
        <div>
          <span>LOW STOCK</span>
          <b>{data.lowStockCount}</b>
          <small className="warning">5 OR FEWER LEFT</small>
        </div>
      </div>
      <div className="admin-grid">
        <section className="chart-box">
          <div>
            <h2>REVENUE</h2>
            <button onClick={() => setShowLastWeek(!showLastWeek)}>
              {showLastWeek ? 'PREVIOUS 7 DAYS⌄' : 'LAST 7 DAYS⌄'}
            </button>
          </div>
          <div className="bars">
            {days.map((day) => (
              <div key={day.date} title={`${day.date}: ${formatPrice(day.revenue)}`}>
                <i style={{ height: `${(day.revenue / highest) * 100}%` }} />
                {/* "2026-12-24" -> "24/12" */}
                <span>{day.date.slice(8)}/{day.date.slice(5, 7)}</span>
              </div>
            ))}
          </div>
        </section>
        <section className="top-products">
          <h2>TOP PRODUCTS</h2>
          {data.topProducts.length === 0 && <p className="tab-note">No sales yet.</p>}
          {data.topProducts.map((product, index) => (
            <div className="no-image" key={product.name}>
              <b>0{index + 1}</b>
              <span>
                {product.name}
                <small>{product.sold} SOLD</small>
              </span>
              <strong>{formatPrice(product.revenue)}</strong>
            </div>
          ))}
        </section>
      </div>
    </>
  )
}
