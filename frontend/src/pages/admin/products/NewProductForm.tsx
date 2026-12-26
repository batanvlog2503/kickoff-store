// Form thêm sản phẩm. Sản phẩm mới ở trạng thái INACTIVE nên khách chưa thấy
import { useState } from 'react'
import type { FormEvent } from 'react'
import { createProduct, getKitOptions } from '../../../api/admin.ts'
import type { AdminProduct } from '../../../api/admin.ts'
import { getError } from '../../../api/errors.ts'
import { useLoad } from '../../../hooks/useLoad.ts'
import { toSlug } from '../../../utils/slug.ts'
import { AdminField } from '../common/AdminField.tsx'

export function NewProductForm({ onCreated }: { onCreated: (product: AdminProduct) => void }) {
  const [name, setName] = useState('')
  const [kitSearch, setKitSearch] = useState('')
  const [kitId, setKitId] = useState('')
  const [error, setError] = useState('')
  const { data: kits } = useLoad(() => getKitOptions(kitSearch), kitSearch)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const slug = toSlug(name)
    if (slug === '') {
      setError('Enter a product name.')
      return
    }
    try {
      onCreated(await createProduct({ name: name.trim(), slug, kitDesignId: kitId || undefined }))
    } catch (failure) {
      setError(getError(failure).message)
    }
  }

  // Gõ tìm mẫu áo khác thì bỏ mẫu đang chọn
  function changeKitSearch(value: string) {
    setKitSearch(value)
    setKitId('')
  }

  return (
    <form className="admin-form" onSubmit={(event) => void handleSubmit(event)}>
      <AdminField label="Product name">
        <input maxLength={200} value={name} onChange={(event) => setName(event.target.value)} />
      </AdminField>
      <AdminField label="Find a kit design">
        <input
          placeholder="Arsenal"
          value={kitSearch}
          onChange={(event) => changeKitSearch(event.target.value)}
        />
      </AdminField>
      <AdminField label="Kit design">
        <select value={kitId} onChange={(event) => setKitId(event.target.value)}>
          <option value="">No kit design</option>
          {kits?.map((kit) => (
            <option key={kit.id} value={kit.id}>
              {kit.name}
            </option>
          ))}
        </select>
      </AdminField>
      {error && <p className="admin-error">{error}</p>}
      <button className="admin-btn">CREATE PRODUCT</button>
    </form>
  )
}
