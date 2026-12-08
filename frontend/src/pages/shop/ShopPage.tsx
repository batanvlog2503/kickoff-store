// Trang cửa hàng: tìm kiếm, bộ lọc, sắp xếp
import { useState } from 'react'
import type { Product } from '../../types/product.ts'
import { Icon } from '../../components/common/Icon.tsx'
import { ProductCard } from '../../components/product/ProductCard.tsx'
import { products } from '../../mocks/products.ts'
import { CatalogToolbar } from './CatalogToolbar.tsx'
import { FilterSidebar } from './FilterSidebar.tsx'
import { filterProducts, matchesKeyword } from './filterProducts.ts'

export function ShopPage({
  openProduct,
  wishlist,
  toggleWish,
  quickView,
  addToBag,
}: {
  openProduct: (p: Product) => void;
  wishlist: number[];
  toggleWish: (id: number) => void;
  quickView: (p: Product) => void;
  addToBag: (p: Product) => void;
}) {
  const [selected, setSelected] = useState<Record<string, string[]>>({});
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("Featured");
  const [minPrice, setMinPrice] = useState(0);
  const [maxPrice, setMaxPrice] = useState(160);
  const [visible, setVisible] = useState(12);
  const [filterOpen, setFilterOpen] = useState(false);
  const toggleFilter = (key: string, value: string) =>
    setSelected((current) => {
      const group = current[key] || [];
      return {
        ...current,
        [key]: group.includes(value) ? group.filter((item) => item !== value) : [...group, value],
      };
    });
  const activeChips = Object.entries(selected).flatMap(([key, values]) =>
    values.map((value) => ({ key, value })),
  );
  const results = filterProducts(products, { query, minPrice, maxPrice, selected, sort });
  const suggestions = query ? products.filter((p) => matchesKeyword(p, query)).slice(0, 4) : [];
  const clearAll = () => {
    setSelected({});
    setMinPrice(0);
    setMaxPrice(160);
    setQuery("");
  };
  return (
    <main className="shop-page">
      <div className="catalog-breadcrumb">HOME / SHOP / ALL FOOTBALL JERSEYS</div>
      <div className="catalog-head">
        <div>
          <span className="kicker red">THE COMPLETE COLLECTION</span>
          <h1>{query ? "SEARCH RESULTS" : "ALL FOOTBALL JERSEYS"}</h1>
          <p>
            {query
              ? `Matching “${query}” across products, clubs, players and seasons.`
              : "Every club. Every nation. Every era."}
          </p>
        </div>
        <span>{results.length.toString().padStart(2, "0")} PRODUCTS</span>
      </div>
      <CatalogToolbar
        query={query}
        setQuery={setQuery}
        onSearch={(value) => {
          setQuery(value);
          setVisible(12);
        }}
        suggestions={suggestions}
        quickView={quickView}
        filterCount={activeChips.length}
        onToggleFilters={() => setFilterOpen(!filterOpen)}
        sort={sort}
        setSort={setSort}
      />
      {activeChips.length > 0 && (
        <div className="filter-chips">
          {activeChips.map(({ key, value }) => (
            <button key={`${key}-${value}`} onClick={() => toggleFilter(key, value)}>
              {value} <Icon name="close" size={13} />
            </button>
          ))}
          <button className="clear-filters" onClick={clearAll}>
            CLEAR ALL FILTERS
          </button>
        </div>
      )}
      <div className="catalog-layout">
        <FilterSidebar
          open={filterOpen}
          onClose={() => setFilterOpen(false)}
          selected={selected}
          toggleFilter={toggleFilter}
          minPrice={minPrice}
          setMinPrice={setMinPrice}
          maxPrice={maxPrice}
          setMaxPrice={setMaxPrice}
        />
        <div className="catalog-results">
          {results.length ? (
            <>
              <div className="product-grid catalog-grid">
                {results.slice(0, visible).map((p) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    onOpen={() => openProduct(p)}
                    onWish={() => toggleWish(p.id)}
                    wished={wishlist.includes(p.id)}
                    onQuick={() => quickView(p)}
                    onAdd={() => addToBag(p)}
                  />
                ))}
              </div>
              {visible < results.length && (
                <div className="load-more">
                  <span>
                    SHOWING {visible} OF {results.length}
                  </span>
                  <i>
                    <b style={{ width: `${(visible / results.length) * 100}%` }} />
                  </i>
                  <button className="btn dark" onClick={() => setVisible((count) => count + 8)}>
                    LOAD MORE
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="catalog-empty">
              <span className="empty-k">K</span>
              <h2>NO JERSEYS FOUND.</h2>
              <p>Try another search or remove a few filters.</p>
              <button className="btn dark" onClick={clearAll}>
                CLEAR ALL FILTERS
              </button>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
