// Thêm một size cho sản phẩm
import { useState } from 'react'
import type { FormEvent } from 'react'
import { createVariant } from '../../../api/admin.ts'
import { getError } from '../../../api/errors.ts'
import type { Version } from '../../../types/product.ts'
import { AdminField } from '../common/AdminField.tsx'

const versions: Version[] = ['FAN', 'PLAYER', 'RETRO', 'CUSTOM']
const sizes = ['S', 'M', 'L', 'XL', 'XXL']

export function NewVariantForm({
  productId,
  onCreated,
}: {
  productId: string
  onCreated: () => void
}) {
  const [version, setVersion] = useState<Version>('FAN')
  const [size, setSize] = useState('M')
  const [price, setPrice] = useState('')
  const [stock, setStock] = useState('')
  const [error, setError] = useState('')

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!(Number(price) > 0) || !Number.isInteger(Number(stock)) || Number(stock) < 0) {
      setError('Enter a price above 0 and a whole number for stock.')
      return
    }
    try {
      await createVariant(productId, {
        sku: `P${productId}-${version}-${size}`, // ví dụ P12-FAN-M, mỗi size một mã riêng
        versionType: version,
        size,
        price: Number(price),
        stockQuantity: Number(stock),
      })
      setError('')
      onCreated()
    } catch (failure) {
      setError(getError(failure).message)
    }
  }

  return (
    <form className="admin-form" onSubmit={(event) => void handleSubmit(event)}>
      <AdminField label="Version">
        <select value={version} onChange={(event) => setVersion(event.target.value as Version)}>
          {versions.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
      </AdminField>
      <AdminField label="Size">
        <select value={size} onChange={(event) => setSize(event.target.value)}>
          {sizes.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
      </AdminField>
      <AdminField label="Price (VND)">
        <input type="number" value={price} onChange={(event) => setPrice(event.target.value)} />
      </AdminField>
      <AdminField label="Stock">
        <input type="number" value={stock} onChange={(event) => setStock(event.target.value)} />
      </AdminField>
      {error && <p className="admin-error">{error}</p>}
      <button className="admin-btn">ADD SIZE</button>
    </form>
  )
}
