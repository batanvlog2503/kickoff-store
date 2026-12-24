// Sửa giá, tồn kho và ảnh của một sản phẩm
import { useState } from 'react'
import { adjustStock, getAdminVariants, updateVariantPrice } from '../../../api/admin.ts'
import type { AdminProduct } from '../../../api/admin.ts'
import { getError } from '../../../api/errors.ts'
import { useLoad } from '../../../hooks/useLoad.ts'
import { ImageManager } from './ImageManager.tsx'
import { NewVariantForm } from './NewVariantForm.tsx'
import { VariantRow } from './VariantRow.tsx'

export function ProductEditor({
  product,
  onChange,
  close,
}: {
  product: AdminProduct
  onChange: () => void
  close: () => void
}) {
  const { data: variants, error, reload } = useLoad(() => getAdminVariants(product.id), product.id)
  const [message, setMessage] = useState('')

  async function run(action: Promise<unknown>) {
    try {
      await action
      setMessage('Saved.')
    } catch (failure) {
      setMessage(getError(failure).message)
    }
    await reload()
    onChange()
  }

  return (
    <section className="admin-panel">
      <button className="text-button" onClick={close}>
        ← ALL PRODUCTS
      </button>
      <h2 className="editor-title">{product.name}</h2>
      {(error || message) && <p className="tab-note">{error || message}</p>}

      <ImageManager productId={product.id} productName={product.name} onChange={onChange} />

      <table className="admin-table">
        <thead>
          <tr>
            <th>SKU</th>
            <th>VERSION</th>
            <th>SIZE</th>
            <th>PRICE</th>
            <th>STOCK</th>
          </tr>
        </thead>
        <tbody>
          {variants?.map((variant) => (
            <VariantRow
              key={variant.id}
              variant={variant}
              savePrice={(price) => void run(updateVariantPrice(variant.id, price))}
              changeStock={(delta) => void run(adjustStock(variant.id, delta))}
            />
          ))}
        </tbody>
      </table>
      <NewVariantForm
        productId={product.id}
        onCreated={() => {
          void reload()
          onChange()
        }}
      />
    </section>
  )
}
