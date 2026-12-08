import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import { getProducts } from '../api/products.ts'
import type { Product, ProductSort } from '../api/products.ts'
import { ProductCard } from '../components/ProductCard.tsx'

const PAGE_SIZE = 12

export function ProductListPage() {
  // Bước 1: đọc trang, từ khóa, cách sắp xếp từ URL (F5 vẫn giữ nguyên)
  const [params, setParams] = useSearchParams()
  const page = Number(params.get('page')) || 1
  const search = params.get('search') || ''
  const sort: ProductSort = params.get('sort') === 'name' ? 'name' : 'newest'

  const [products, setProducts] = useState<Product[]>([])
  const [total, setTotal] = useState(0)
  const [error, setError] = useState('')

  // Đang tải = dữ liệu đang có chưa khớp với bộ lọc trên URL
  const currentFilter = `${page}|${search}|${sort}`
  const [loadedFilter, setLoadedFilter] = useState('')
  const loading = loadedFilter !== currentFilter

  // Bước 2: gọi API mỗi khi page, search hoặc sort đổi
  useEffect(() => {
    // Tránh trường hợp request cũ về sau ghi đè request mới
    let isOldRequest = false
    getProducts({ page, limit: PAGE_SIZE, search, sort })
      .then((data) => {
        if (isOldRequest) return
        setProducts(data.items)
        setTotal(data.total)
        setError('')
        setLoadedFilter(`${page}|${search}|${sort}`)
      })
      .catch((err: Error) => {
        if (isOldRequest) return
        setError(err.message)
        setLoadedFilter(`${page}|${search}|${sort}`)
      })

    return () => {
      isOldRequest = true
    }
  }, [page, search, sort])

  const totalPages = Math.ceil(total / PAGE_SIZE)

  // Bước 3: người dùng đổi bộ lọc thì ghi lại lên URL
  function changeUrl(newPage: number, newSearch: string, newSort: string) {
    setParams({ page: String(newPage), search: newSearch, sort: newSort })
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const keyword = String(formData.get('keyword')).trim()
    changeUrl(1, keyword, sort)
  }

  return (
    <main>
      <div className="breadcrumbs">TRANG CHỦ / TẤT CẢ ÁO ĐẤU</div>

      <div className="catalog-head">
        <div>
          <span className="kicker">BỘ SƯU TẬP ĐẦY ĐỦ</span>
          <h1>{search ? 'KẾT QUẢ TÌM KIẾM' : 'TẤT CẢ ÁO ĐẤU'}</h1>
          <p>{search ? `Từ khóa: “${search}”` : 'Mọi câu lạc bộ. Mọi quốc gia. Mọi thời đại.'}</p>
        </div>
        {!loading && !error && <span className="total">{total} SẢN PHẨM</span>}
      </div>

      <div className="catalog-tools row g-3 mx-0">
        <form className="col-md-7 col-lg-6 d-flex gap-2" role="search" onSubmit={handleSearch}>
          {/* key: đổi từ khóa trên URL thì ô nhập cập nhật theo */}
          <input key={search} name="keyword" className="form-control" defaultValue={search} placeholder="Tìm theo tên áo..." />
          <button type="submit" className="btn btn-dark">
            Tìm
          </button>
        </form>
        <div className="col-md-4 col-lg-3 ms-auto">
          <select className="form-select" aria-label="Sắp xếp" value={sort} onChange={(event) => changeUrl(1, search, event.target.value)}>
            <option value="newest">Nổi bật, mới nhất</option>
            <option value="name">Theo tên</option>
          </select>
        </div>
      </div>

      <div className="catalog-body">
        {loading && <p className="page-message">Đang tải...</p>}
        {!loading && error && <p className="alert alert-danger">Không tải được sản phẩm: {error}</p>}
        {!loading && !error && products.length === 0 && <p className="page-message">Không tìm thấy áo nào.</p>}

        {!loading && !error && (
          <div className="row row-cols-2 row-cols-md-3 row-cols-xl-4 g-3">
            {products.map((product) => (
              <div className="col" key={product.id}>
                <ProductCard product={product} />
              </div>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="d-flex justify-content-center align-items-center gap-3 mt-5">
            <button className="btn btn-outline-dark" disabled={page <= 1} onClick={() => changeUrl(page - 1, search, sort)}>
              Trước
            </button>
            <span>
              Trang {page} / {totalPages}
            </span>
            <button className="btn btn-outline-dark" disabled={page >= totalPages} onClick={() => changeUrl(page + 1, search, sort)}>
              Sau
            </button>
          </div>
        )}
      </div>
    </main>
  )
}
