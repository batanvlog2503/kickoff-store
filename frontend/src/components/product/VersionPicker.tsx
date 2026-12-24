// Chọn phiên bản áo, dùng ở trang chi tiết và hộp xem nhanh
import type { Version } from '../../types/product.ts'

export function VersionPicker({
  title,
  versions,
  value,
  onChange,
}: {
  title: string
  versions: Version[] // các phiên bản áo này có bán
  value: Version // phiên bản đang chọn
  onChange: (version: Version) => void // báo cho component cha khi khách chọn cái khác
}) {
  return (
    <div className="choice">
      <div>
        <b>{title}</b>
        <span>{value}</span>
      </div>
      <div className="segmented">
        {versions.map((version) => (
          <button
            key={version}
            className={value === version ? 'active' : ''}
            onClick={() => onChange(version)}
          >
            {version}
          </button>
        ))}
      </div>
    </div>
  )
}
