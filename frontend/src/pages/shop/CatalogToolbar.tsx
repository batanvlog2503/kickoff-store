// Ô tìm kiếm (kèm gợi ý), nút mở bộ lọc, ô sắp xếp
import { Icon } from '../../components/common/Icon.tsx'
import type { Product } from '../../types/product.ts'
import { formatPrice } from '../../utils/format.ts'
import { sortOptions } from './filterOptions.ts'

export function CatalogToolbar({
  query,
  setQuery,
  onSearch,
  suggestions,
  quickView,
  filterCount,
  onToggleFilters,
  sort,
  setSort,
}: {
  query: string
  setQuery: (value: string) => void
  onSearch: (value: string) => void
  suggestions: Product[]
  quickView: (p: Product) => void
  filterCount: number
  onToggleFilters: () => void
  sort: string
  setSort: (value: string) => void
}) {
  return (
    <div className="catalog-tools">
      <div className="catalog-search">
        <Icon name="search" />
        <input
          value={query}
          onChange={(event) => onSearch(event.target.value)}
          placeholder="Search jersey, club or season"
        />
        {query && (
          <button aria-label="Clear search" onClick={() => setQuery("")}>
            <Icon name="close" size={17} />
          </button>
        )}
        {query && suggestions.length > 0 && (
          <div className="search-suggestions">
            <span>SUGGESTIONS</span>
            {suggestions.map((product) => (
              <button key={product.id} onClick={() => quickView(product)}>
                <img src={product.image} alt="" />
                <span>
                  <b>{product.name}</b>
                  {product.club} · {product.season}
                </span>
                <strong>{formatPrice(product.price)}</strong>
              </button>
            ))}
          </div>
        )}
      </div>
      <button className="mobile-filter" onClick={onToggleFilters}>
        <Icon name="filter" /> FILTERS {filterCount > 0 && `(${filterCount})`}
      </button>
      <label className="catalog-sort">
        <span>SORT BY</span>
        <select value={sort} onChange={(event) => setSort(event.target.value)}>
          {sortOptions.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
      </label>
    </div>
  )
}
