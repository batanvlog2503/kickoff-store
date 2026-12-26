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

  function handleCreated() {
    void reload()
    onChange()
  }

  return (
    <>
      <button className="text-button" onClick={close}>
        ← ALL PRODUCTS
      </button>
      <h2 className="editor-title">{product.name}</h2>
      {error && <p className="admin-error">{error}</p>}
      {message && <p className="tab-note">{message}</p>}

      <section className="admin-panel">
        <h2>PHOTOS</h2>
        <ImageManager productId={product.id} productName={product.name} onChange={onChange} />
      </section>

      <section className="admin-panel">
        <h2>SIZES, PRICE AND STOCK</h2>
        <div className="table-scroll">
          <table className="admin-table">
            <thead>
              <tr>
                <th>SKU</th>
                <th>Version</th>
                <th>Size</th>
                <th>Price (VND)</th>
                <th>In stock</th>
                <th>Add or remove stock</th>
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
        </div>
        {variants?.length === 0 && <p className="tab-note">No sizes yet. Add one below.</p>}
      </section>

      <section className="admin-panel">
        <h2>NEW SIZE</h2>
        <NewVariantForm productId={product.id} onCreated={handleCreated} />
      </section>
    </>
  )
}
