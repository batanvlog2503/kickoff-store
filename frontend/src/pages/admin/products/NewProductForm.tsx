// Form thêm sản phẩm. Sản phẩm mới ở trạng thái INACTIVE nên khách chưa thấy
import { useState } from 'react'
import type { FormEvent } from 'react'
import { createProduct, getKitOptions } from '../../../api/admin.ts'
import type { AdminProduct } from '../../../api/admin.ts'
import { getError } from '../../../api/errors.ts'
import { FormField } from '../../../components/common/FormField.tsx'
import { useLoad } from '../../../hooks/useLoad.ts'
import { toSlug } from '../../../utils/slug.ts'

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

  return (
    <form className="form-area admin-form" onSubmit={(event) => void handleSubmit(event)}>
      <FormField placeholder="Product name" maxLength={200} value={name} onChange={setName} />
      <FormField
        placeholder="Find a kit design"
        value={kitSearch}
        onChange={(value) => {
          setKitSearch(value)
          setKitId('')
        }}
      />
      <select
        aria-label="Kit design"
        value={kitId}
        onChange={(event) => setKitId(event.target.value)}
      >
        <option value="">No kit design</option>
        {kits?.map((kit) => (
          <option key={kit.id} value={kit.id}>
            {kit.name}
          </option>
        ))}
      </select>
      {error && <small className="field-error">{error}</small>}
      <button className="btn dark">CREATE PRODUCT</button>
    </form>
  )
}
