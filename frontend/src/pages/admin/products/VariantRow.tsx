// Một dòng size trong bảng: sửa giá, cộng trừ tồn kho
import { useState } from 'react'
import type { AdminVariant } from '../../../api/admin.ts'

export function VariantRow({
  variant,
  savePrice,
  changeStock,
}: {
  variant: AdminVariant
  savePrice: (price: number) => void
  changeStock: (delta: number) => void
}) {
  const [price, setPrice] = useState(String(variant.price))
  const [delta, setDelta] = useState('')

  const canSavePrice = Number(price) > 0 && Number(price) !== variant.price
  const canChangeStock = Number.isInteger(Number(delta)) && Number(delta) !== 0

  function applyStock() {
    changeStock(Number(delta))
    setDelta('')
  }

  return (
    <tr>
      <td>{variant.sku}</td>
      <td>{variant.versionType}</td>
      <td>{variant.size}</td>
      <td>
        <input
          type="number"
          aria-label={`Price of ${variant.sku}`}
          value={price}
          onChange={(event) => setPrice(event.target.value)}
        />
        <button disabled={!canSavePrice} onClick={() => savePrice(Number(price))}>
          SAVE
        </button>
      </td>
      <td>
        {/* Còn từ 5 áo trở xuống thì tô đỏ */}
        <b className={variant.stockQuantity <= 5 ? 'low' : ''}>{variant.stockQuantity}</b>
      </td>
      <td>
        {/* Nhập 10 là thêm 10 áo, -2 là bớt 2 áo */}
        <input
          type="number"
          placeholder="+10 / -2"
          aria-label={`Change stock of ${variant.sku}`}
          value={delta}
          onChange={(event) => setDelta(event.target.value)}
        />
        <button disabled={!canChangeStock} onClick={applyStock}>
          APPLY
        </button>
      </td>
    </tr>
  )
}
