// Bảng sản phẩm: tìm, lọc, thêm mới, mở trang sửa
import { useState } from 'react'
import { getAdminProducts, updateProductStatus } from '../../../api/admin.ts'
import type { AdminProduct, ProductStatus } from '../../../api/admin.ts'
import { getError } from '../../../api/errors.ts'
import { Pager } from '../../../components/common/Pager.tsx'
import { useLoad } from '../../../hooks/useLoad.ts'
import { FilterButtons } from '../common/FilterButtons.tsx'
import { NewProductForm } from '../products/NewProductForm.tsx'
import { ProductEditor } from '../products/ProductEditor.tsx'
import { ProductRow } from '../products/ProductRow.tsx'
import { productStatuses } from '../products/productStatuses.ts'

const PAGE_SIZE = 20

export function ProductsTab({ onCatalogChange }: { onCatalogChange: () => Promise<void> }) {
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState('') // '' là tất cả
  const [page, setPage] = useState(1)
  const [message, setMessage] = useState('')
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<AdminProduct | null>(null)

  const { data, error, reload } = useLoad(
    () => getAdminProducts(keyword, status, page),
    `${keyword}|${status}|${page}`,
  )
  const total = data?.total ?? 0

  // Đổi từ khóa hoặc bộ lọc thì quay về trang 1
  function changeKeyword(value: string) {
    setKeyword(value)
    setPage(1)
  }

  function changeFilter(value: string) {
    setStatus(value)
    setPage(1)
  }

  // Tải lại cả bảng này lẫn sản phẩm ngoài cửa hàng
  function refresh() {
    void reload()
    void onCatalogChange()
  }

  // Áo mới chưa có size và ảnh, nên mở luôn trang sửa để thêm
  function handleCreated(product: AdminProduct) {
    setAdding(false)
    setEditing(product)
    refresh()
  }

  async function changeStatus(id: string, newStatus: ProductStatus) {
    try {
      await updateProductStatus(id, newStatus)
      setMessage('')
    } catch (failure) {
      setMessage(getError(failure).message)
    }
    refresh()
  }

  if (editing) {
    return <ProductEditor product={editing} onChange={refresh} close={() => setEditing(null)} />
  }

  return (
    <section className="admin-panel">
      <div className="admin-actions">
        <input
          className="admin-search"
          placeholder="Search products"
          aria-label="Search products"
          value={keyword}
          onChange={(event) => changeKeyword(event.target.value)}
        />
        <button className="admin-btn" onClick={() => setAdding(!adding)}>
          {adding ? 'CLOSE' : 'ADD PRODUCT'}
        </button>
      </div>
      {adding && <NewProductForm onCreated={handleCreated} />}
      <FilterButtons options={productStatuses} value={status} onChange={changeFilter} />
      {error && <p className="admin-error">{error}</p>}
      {message && <p className="admin-error">{message}</p>}

      <div className="table-scroll">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Kit</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {data?.items.map((product) => (
              <ProductRow
                key={product.id}
                product={product}
                onEdit={() => setEditing(product)}
                onStatusChange={(newStatus) => void changeStatus(product.id, newStatus)}
              />
            ))}
          </tbody>
        </table>
      </div>
      {data?.items.length === 0 && <p className="tab-note">No products found.</p>}
      <Pager page={page} totalPages={Math.ceil(total / PAGE_SIZE)} onChange={setPage} />
    </section>
  )
}
