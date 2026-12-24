import { useState } from 'react'
import { getAdminProducts, updateProductStatus } from '../../../api/admin.ts'
import type { AdminProduct, ProductStatus } from '../../../api/admin.ts'
import { getError } from '../../../api/errors.ts'
import { Pager } from '../../../components/common/Pager.tsx'
import { useLoad } from '../../../hooks/useLoad.ts'
import { NewProductForm } from '../products/NewProductForm.tsx'
import { ProductEditor } from '../products/ProductEditor.tsx'

const statuses: ProductStatus[] = ['ACTIVE', 'INACTIVE', 'ARCHIVED']
const PAGE_SIZE = 20

export function ProductsTab({ onCatalogChange }: { onCatalogChange: () => Promise<void> }) {
  const [keyword, setKeyword] = useState('')
  const [page, setPage] = useState(1)
  const [message, setMessage] = useState('')
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<AdminProduct | null>(null)
  const { data, error, reload } = useLoad(
    () => getAdminProducts(keyword, page),
    `${keyword}|${page}`,
  )

  // Tải lại cả bảng này lẫn sản phẩm ngoài cửa hàng
  function refresh() {
    void reload()
    void onCatalogChange()
  }

  async function changeStatus(id: string, status: ProductStatus) {
    try {
      await updateProductStatus(id, status)
      setMessage('')
    } catch (failure) {
      setMessage(getError(failure).message)
    }
    refresh()
  }

  if (editing) {
    return (
      <ProductEditor
        product={editing}
        onChange={refresh}
        close={() => setEditing(null)}
      />
    )
  }

  return (
    <section className="admin-panel">
      <div className="admin-actions">
        <input
          className="admin-search"
          placeholder="Search products"
          aria-label="Search products"
          value={keyword}
          onChange={(event) => {
            setKeyword(event.target.value)
            setPage(1)
          }}
        />
        <button className="btn dark" onClick={() => setAdding(!adding)}>
          {adding ? 'CLOSE' : 'ADD PRODUCT'}
        </button>
      </div>
      {adding && (
        <NewProductForm
          onCreated={(product) => {
            // Áo mới chưa có size và ảnh, nên mở luôn trang sửa để thêm
            setAdding(false)
            setEditing(product)
            refresh()
          }}
        />
      )}
      {(error || message) && <p className="field-error">{error || message}</p>}
      <table className="admin-table">
        <thead>
          <tr>
            <th>PRODUCT</th>
            <th>KIT</th>
            <th>STATUS</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {data?.items.map((product) => (
            <tr key={product.id}>
              <td className="product-cell">
                <img src={product.imageUrls[0] ?? '/favicon.svg'} alt="" />
                {product.name}
              </td>
              <td>{product.kitDesign?.name}</td>
              <td>
                <select
                  aria-label={`Status of ${product.name}`}
                  value={product.status}
                  onChange={(event) =>
                    void changeStatus(product.id, event.target.value as ProductStatus)
                  }
                >
                  {statuses.map((status) => (
                    <option key={status}>{status}</option>
                  ))}
                </select>
              </td>
              <td>
                <button onClick={() => setEditing(product)}>PRICE, STOCK, IMAGES</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {data?.items.length === 0 && <p className="tab-note">No products match “{keyword}”.</p>}
      <Pager
        page={page}
        totalPages={Math.ceil((data?.total ?? 0) / PAGE_SIZE)}
        onChange={setPage}
      />
    </section>
  )
}
