// Thẻ sản phẩm
import type { Product } from '../../types/product.ts'
import { formatPrice } from '../../utils/format.ts'
import { Icon } from '../common/Icon.tsx'

export function ProductCard({
  product,
  onOpen,
  onWish,
  wished,
  onQuick,
  onAdd,
}: {
  product: Product;
  onOpen: () => void;
  onWish: () => void;
  wished: boolean;
  onQuick?: () => void;
  onAdd?: () => void;
}) {
  return (
    <article className="product-card">
      <div className="product-image" onClick={onOpen}>
        {product.tag && <span className="tag">{product.tag}</span>}
        <img className="primary" src={product.image} alt={product.name} />
        <img className="secondary" src={product.hover} alt={`${product.name} back`} />
        <button
          className={`heart-btn ${wished ? "wished" : ""}`}
          onClick={(e) => {
            e.stopPropagation();
            onWish();
          }}
          aria-label="Add to wishlist"
        >
          <Icon name="heart" size={19} />
        </button>
        <div className="card-actions">
          <button
            className="quick"
            onClick={(e) => {
              e.stopPropagation();
              (onQuick || onOpen)();
            }}
          >
            QUICK VIEW
          </button>
          {onAdd && (
            <button
              className="quick-add"
              disabled={!product.stock}
              onClick={(e) => {
                e.stopPropagation();
                onAdd();
              }}
            >
              {product.stock ? "QUICK ADD" : "SOLD OUT"}
            </button>
          )}
        </div>
      </div>
      <div className="product-info" onClick={onOpen}>
        <div>
          <h3>{product.name}</h3>
          <p>
            {product.club} · {product.season}
          </p>
          <p className="product-spec">
            {product.versions.join(" / ")} · {product.sizes.join(" / ")}
          </p>
        </div>
        <strong>{formatPrice(product.price)}</strong>
      </div>
    </article>
  );
}
