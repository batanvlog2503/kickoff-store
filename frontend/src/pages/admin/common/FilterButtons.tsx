// Hàng nút lọc theo trạng thái, nút đầu tiên là ALL
export function FilterButtons({
  options,
  value,
  onChange,
}: {
  options: string[]
  value: string // '' là đang xem tất cả
  onChange: (value: string) => void
}) {
  return (
    <div className="filter-buttons">
      <button className={value === '' ? 'active' : ''} onClick={() => onChange('')}>
        ALL
      </button>
      {options.map((option) => (
        <button
          key={option}
          className={value === option ? 'active' : ''}
          onClick={() => onChange(option)}
        >
          {option}
        </button>
      ))}
    </div>
  )
}
