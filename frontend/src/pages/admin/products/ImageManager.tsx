// Ảnh của sản phẩm: tải ảnh mới lên, chọn ảnh chính, xóa ảnh
import { useState } from 'react'
import {
  deleteProductImage,
  getAdminImages,
  makePrimaryImage,
  uploadProductImage,
} from '../../../api/admin.ts'
import { getError } from '../../../api/errors.ts'
import { useLoad } from '../../../hooks/useLoad.ts'

export function ImageManager({
  productId,
  productName,
  onChange,
}: {
  productId: string
  productName: string
  onChange: () => void
}) {
  const { data: images, error, reload } = useLoad(() => getAdminImages(productId), productId)
  const [message, setMessage] = useState('')

  async function run(action: Promise<unknown>) {
    setMessage('Saving...')
    try {
      await action
      setMessage('')
    } catch (failure) {
      setMessage(getError(failure).message)
    }
    await reload()
    onChange()
  }

  return (
    <div className="image-manager">
      {(error || message) && <p className="tab-note">{error || message}</p>}
      <div className="image-list">
        {images?.map((image) => (
          <figure key={image.id}>
            <img src={image.mediaAsset.publicUrl} alt={productName} />
            <figcaption>
              {image.isPrimary ? (
                <b>MAIN</b>
              ) : (
                <button onClick={() => void run(makePrimaryImage(image.id))}>SET AS MAIN</button>
              )}
              <button
                onClick={() => {
                  if (window.confirm('Remove this image?')) void run(deleteProductImage(image.id))
                }}
              >
                REMOVE
              </button>
            </figcaption>
          </figure>
        ))}
        <label className="image-add">
          + ADD IMAGE
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(event) => {
              const file = event.target.files?.[0]
              // Ảnh đầu tiên của sản phẩm thì làm ảnh chính luôn
              if (file) void run(uploadProductImage(productId, file, images?.length === 0))
              event.target.value = '' // để chọn lại đúng file đó vẫn được
            }}
          />
        </label>
      </div>
    </div>
  )
}
