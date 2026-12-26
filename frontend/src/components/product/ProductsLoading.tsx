// Khung xám giữ chỗ cho các thẻ sản phẩm trong lúc tải
const cards = [1, 2, 3, 4, 5, 6, 7, 8]

export function ProductsLoading() {
  return (
    <main className="products-loading" role="status" aria-label="Loading jerseys">
      <div className="skeleton skeleton-title" />
      <div className="product-grid">
        {cards.map((card) => (
          <div key={card}>
            <div className="skeleton product-image" />
            <div className="skeleton skeleton-line" />
            <div className="skeleton skeleton-line short" />
          </div>
        ))}
      </div>
    </main>
  )
}
