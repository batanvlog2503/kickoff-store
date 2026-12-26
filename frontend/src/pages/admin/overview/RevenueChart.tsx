// Biểu đồ cột doanh thu 7 ngày
import { useState } from 'react'
import { formatPrice } from '../../../utils/format.ts'

type Day = { date: string; revenue: number }

// "2026-12-24" -> "24/12"
function shortDate(date: string) {
  const [, month, day] = date.split('-')
  return `${day}/${month}`
}

export function RevenueChart({ last14Days }: { last14Days: Day[] }) {
  const [week, setWeek] = useState('this')

  // Backend trả 14 ngày, cũ trước mới sau: 7 ngày đầu là tuần trước
  const days = week === 'this' ? last14Days.slice(7) : last14Days.slice(0, 7)

  // Ngày cao nhất chiếm 100% chiều cao. Thêm số 1 để không chia cho 0
  const highest = Math.max(...days.map((day) => day.revenue), 1)
  const total = days.reduce((sum, day) => sum + day.revenue, 0)

  return (
    <section className="admin-panel">
      <div className="panel-title">
        <h2>REVENUE</h2>
        <select aria-label="Week" value={week} onChange={(event) => setWeek(event.target.value)}>
          <option value="this">Last 7 days</option>
          <option value="previous">Previous 7 days</option>
        </select>
      </div>
      <p className="chart-total">{formatPrice(total)}</p>

      <div className="bars">
        {days.map((day) => (
          <div key={day.date} title={`${shortDate(day.date)}: ${formatPrice(day.revenue)}`}>
            <i style={{ height: `${(day.revenue / highest) * 100}%` }} />
          </div>
        ))}
      </div>
      <div className="bar-dates">
        {days.map((day) => (
          <span key={day.date}>{shortDate(day.date)}</span>
        ))}
      </div>
    </section>
  )
}
