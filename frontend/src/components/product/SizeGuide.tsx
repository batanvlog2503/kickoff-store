// Bảng size, mở từ trang chi tiết và chân trang
import { Icon } from '../common/Icon.tsx'

// Số đo mẫu (cm), cần thay bằng số đo thật của shop
const rows = [
  { size: 'XS', chest: '86–91', length: '68' },
  { size: 'S', chest: '91–96', length: '70' },
  { size: 'M', chest: '96–101', length: '72' },
  { size: 'L', chest: '101–106', length: '74' },
  { size: 'XL', chest: '106–112', length: '76' },
  { size: 'XXL', chest: '112–118', length: '78' },
]

export function SizeGuide({ close }: { close: () => void }) {
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={close}>
      <div
        className="size-guide"
        role="dialog"
        aria-modal="true"
        aria-label="Size guide"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button className="modal-close" onClick={close} aria-label="Close size guide">
          <Icon name="close" />
        </button>
        <h2>SIZE GUIDE</h2>
        <table>
          <thead>
            <tr>
              <th>SIZE</th>
              <th>CHEST (CM)</th>
              <th>LENGTH (CM)</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.size}>
                <td>{row.size}</td>
                <td>{row.chest}</td>
                <td>{row.length}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
