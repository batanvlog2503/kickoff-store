// Nút tăng giảm số lượng, dùng ở giỏ hàng, chi tiết sản phẩm và xem nhanh
import { Icon } from './Icon.tsx'

export function QuantityStepper({
  value,
  onDecrease,
  onIncrease,
  iconSize = 15,
}: {
  value: number
  onDecrease: () => void
  onIncrease: () => void
  iconSize?: number
}) {
  return (
    <div className="qty">
      <button onClick={onDecrease}>
        <Icon name="minus" size={iconSize} />
      </button>
      <span>{value}</span>
      <button onClick={onIncrease}>
        <Icon name="plus" size={iconSize} />
      </button>
    </div>
  )
}
