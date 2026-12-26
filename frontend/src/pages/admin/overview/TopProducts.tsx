// Những áo bán chạy nhất
import { formatPrice } from '../../../utils/format.ts'

type TopProduct = { name: string; sold: number; revenue: number }

export function TopProducts({ products }: { products: TopProduct[] }) {
  return (
    <section className="admin-panel">
      <div className="panel-title">
        <h2>TOP PRODUCTS</h2>
      </div>
      {products.length === 0 && <p className="tab-note">No sales yet.</p>}
      {products.map((product) => (
        <div className="list-row" key={product.name}>
          <div>
            <b>{product.name}</b>
            <small>{product.sold} sold</small>
          </div>
          <strong>{formatPrice(product.revenue)}</strong>
        </div>
      ))}
    </section>
  )
}
