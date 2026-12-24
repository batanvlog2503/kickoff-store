// Trang cửa hàng: tìm kiếm, bộ lọc, sắp xếp
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import type { Product } from '../../types/product.ts'
import { Icon } from '../../components/common/Icon.tsx'
import { ProductCard } from '../../components/product/ProductCard.tsx'
import { CatalogToolbar } from './CatalogToolbar.tsx'
import { FilterSidebar } from './FilterSidebar.tsx'
import { getFilterGroups, MAX_PRICE } from './filterOptions.ts'
import { filterProducts, matchesKeyword } from './filterProducts.ts'

export function ShopPage({
  products,
  openProduct,
  wishlist,
  toggleWish,
  quickView,
  addToBag,
}: {
  products: Product[];
  openProduct: (p: Product) => void;
  wishlist: string[];
  toggleWish: (id: string) => void;
  quickView: (p: Product) => void;
  addToBag: (p: Product) => void;
}) {
  // Menu và bộ sưu tập mở trang này kèm bộ lọc trên URL, ví dụ /shop?category=National+Teams
  const [searchParams] = useSearchParams();
  const category = searchParams.get("category");
  const [selected, setSelected] = useState<Record<string, string[]>>(
    category ? { category: [category] } : {},
  );
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState(searchParams.get("sort") ?? "Featured");
  const [minPrice, setMinPrice] = useState(0);
  const [maxPrice, setMaxPrice] = useState(MAX_PRICE);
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
    setMaxPrice(MAX_PRICE);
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
              ? `Matching “${query}” across products, clubs and seasons.`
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
          groups={getFilterGroups(products)}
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
