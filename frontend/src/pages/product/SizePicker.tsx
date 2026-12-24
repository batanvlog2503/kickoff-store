// Chọn size ở trang chi tiết. Size áo không có thì nút bị khóa
const allSizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL']

export function SizePicker({
  availableSizes,
  value,
  onChange,
  openSizeGuide,
}: {
  availableSizes: string[] // các size áo này có bán
  value: string // size đang chọn
  onChange: (size: string) => void
  openSizeGuide: () => void
}) {
  return (
    <div className="choice">
      <div>
        <b>SELECT SIZE</b>
        <button className="guide" onClick={openSizeGuide}>
          SIZE GUIDE
        </button>
      </div>
      <div className="sizes">
        {allSizes.map((size) => (
          <button
            key={size}
            disabled={!availableSizes.includes(size)}
            className={value === size ? 'active' : ''}
            onClick={() => onChange(size)}
          >
            {size}
          </button>
        ))}
      </div>
    </div>
  )
}
