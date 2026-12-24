// Thêm một size cho sản phẩm
import { useState } from 'react'
import type { FormEvent } from 'react'
import { createVariant } from '../../../api/admin.ts'
import { getError } from '../../../api/errors.ts'
import { FormField } from '../../../components/common/FormField.tsx'
import type { Version } from '../../../types/product.ts'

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
    <form className="form-area admin-form" onSubmit={(event) => void handleSubmit(event)}>
      <h2>ADD SIZE</h2>
      <select
        aria-label="New version"
        value={version}
        onChange={(event) => setVersion(event.target.value as Version)}
      >
        {versions.map((item) => (
          <option key={item}>{item}</option>
        ))}
      </select>
      <select aria-label="New size" value={size} onChange={(event) => setSize(event.target.value)}>
        {sizes.map((item) => (
          <option key={item}>{item}</option>
        ))}
      </select>
      <FormField type="number" placeholder="Price (VND)" value={price} onChange={setPrice} />
      <FormField type="number" placeholder="Stock" value={stock} onChange={setStock} />
      {error && <small className="field-error">{error}</small>}
      <button className="btn dark">ADD SIZE</button>
    </form>
  )
}
