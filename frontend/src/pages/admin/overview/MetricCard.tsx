// Một ô số liệu ở đầu trang tổng quan
export function MetricCard({
  label,
  value,
  note,
  warning = false,
}: {
  label: string
  value: string
  note: string
  warning?: boolean // true thì ghi chú có màu đỏ
}) {
  return (
    <div className="metric">
      <span>{label}</span>
      <b>{value}</b>
      <small className={warning ? 'warning' : ''}>{note}</small>
    </div>
  )
}
