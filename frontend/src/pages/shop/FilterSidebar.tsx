// Cột bộ lọc bên trái
import type { FilterGroup } from './filterOptions.ts'
import { Icon } from '../../components/common/Icon.tsx'
import { MAX_PRICE } from './filterOptions.ts'

export function FilterSidebar({
  groups,
  open,
  onClose,
  selected,
  toggleFilter,
  minPrice,
  setMinPrice,
  maxPrice,
  setMaxPrice,
}: {
  groups: FilterGroup[]
  open: boolean
  onClose: () => void
  selected: Record<string, string[]>
  toggleFilter: (key: string, value: string) => void
  minPrice: number
  setMinPrice: (value: number) => void
  maxPrice: number
  setMaxPrice: (value: number) => void
}) {
  return (
    <aside className={`filters-sidebar ${open ? "open" : ""}`}>
      <div className="filter-title">
        <b>FILTERS</b>
        <button onClick={onClose}>
          <Icon name="close" />
        </button>
      </div>
      {groups.map((group) => (
        <div className="filter-group" key={group.key}>
          <h3>{group.title}</h3>
          {group.options.map((option) => (
            <label key={option}>
              <input
                type="checkbox"
                checked={(selected[group.key] || []).includes(option)}
                onChange={() => toggleFilter(group.key, option)}
              />
              <i>
                <Icon name="check" size={11} />
              </i>
              <span>{option}</span>
            </label>
          ))}
        </div>
      ))}
      <div className="filter-group price-filter">
        <h3>BY PRICE</h3>
        <input
          type="range"
          min="0"
          max={MAX_PRICE}
          step="50000"
          value={maxPrice}
          onChange={(event) => setMaxPrice(Number(event.target.value))}
        />
        <div>
          <label>
            MIN
            <input
              type="number"
              min="0"
              value={minPrice}
              onChange={(event) => setMinPrice(Number(event.target.value))}
            />
          </label>
          <span>—</span>
          <label>
            MAX
            <input
              type="number"
              max={MAX_PRICE}
              value={maxPrice}
              onChange={(event) => setMaxPrice(Number(event.target.value))}
            />
          </label>
        </div>
      </div>
    </aside>
  )
}
