// Một dòng trong bảng sản phẩm
import type { AdminProduct, ProductStatus } from '../../../api/admin.ts'
import { productStatuses } from './productStatuses.ts'

export function ProductRow({
  product,
  onEdit,
  onStatusChange,
}: {
  product: AdminProduct
  onEdit: () => void
  onStatusChange: (status: ProductStatus) => void
}) {
  const image = product.imageUrls[0] ?? '/favicon.svg' // chưa có ảnh thì dùng logo

  return (
    <tr>
      <td>
        <div className="product-cell">
          <img src={image} alt="" />
          <div>
            <b>{product.name}</b>
            <small>{product.imageUrls.length} photos</small>
          </div>
        </div>
      </td>
      <td>{product.kitDesign?.name ?? '—'}</td>
      <td>
        <select
          aria-label={`Status of ${product.name}`}
          value={product.status}
          onChange={(event) => onStatusChange(event.target.value as ProductStatus)}
        >
          {productStatuses.map((status) => (
            <option key={status}>{status}</option>
          ))}
        </select>
      </td>
      <td>
        <button onClick={onEdit}>EDIT</button>
      </td>
    </tr>
  )
}
