// Trang chi tiết sản phẩm
import { useState } from 'react'
import type { Product } from '../../types/product.ts'
import { Icon } from '../../components/common/Icon.tsx'
import { QuantityStepper } from '../../components/common/QuantityStepper.tsx'

export function ProductDetailPage({
  product,
  addToBag,
  wished,
  toggleWish,
}: {
  product: Product;
  addToBag: (p: Product) => void;
  wished: boolean;
  toggleWish: () => void;
}) {
  const [size, setSize] = useState(product.sizes.includes("M") ? "M" : product.sizes[0]);
  const [version, setVersion] = useState(product.version);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const gallery = [product.image, product.hover, product.image, product.hover];
  return (
    <main className="detail-page">
      <div className="breadcrumbs">
        HOME / {product.club.toUpperCase()} / <b>{product.name.toUpperCase()}</b>
      </div>
      <div className="detail-layout">
        <div className="gallery">
          {gallery.map((img, i) => (
            <div key={i}>
              <img src={img} alt={`${product.name} view ${i + 1}`} />
              <span>{["FRONT", "ON BODY", "DETAIL", "BACK"][i]}</span>
            </div>
          ))}
        </div>
        <aside className="product-panel">
          <span className="kicker red">{product.tag || "KICKOFF EDIT"}</span>
          <h1>{product.name}</h1>
          <p className="meta">
            {product.club} · {product.season}
          </p>
          <h2>${product.price}</h2>
          <div className={`stock-line ${product.stock ? "" : "out"}`}>
            <i /> {product.stock ? "IN STOCK — READY TO SHIP" : "CURRENTLY OUT OF STOCK"}
          </div>
          <p className="tax">Taxes included. Free delivery over $150.</p>
          <div className="choice">
            <div>
              <b>SELECT VERSION</b>
              <span>{version}</span>
            </div>
            <div className="segmented">
              {["FAN", "PLAYER", "RETRO"].map((v) => (
                <button
                  key={v}
                  className={version === v ? "active" : ""}
                  onClick={() => setVersion(v as Product["version"])}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>
          <div className="choice">
            <div>
              <b>SELECT SIZE</b>
              <button className="guide">SIZE GUIDE</button>
            </div>
            <div className="sizes">
              {["XS", "S", "M", "L", "XL", "XXL"].map((s) => (
                <button
                  key={s}
                  disabled={!product.sizes.includes(s)}
                  className={size === s ? "active" : ""}
                  onClick={() => setSize(s)}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
          <label className="custom-field">
            <span>
              PLAYER NAME <small>OPTIONAL</small>
            </span>
            <input placeholder="e.g. SAKA" maxLength={12} />
          </label>
          <label className="custom-field">
            <span>
              NUMBER <small>OPTIONAL</small>
            </span>
            <input placeholder="e.g. 7" maxLength={2} />
          </label>
          <div className="detail-quantity">
            <b>QUANTITY</b>
            <QuantityStepper
              value={quantity}
              onDecrease={() => setQuantity(Math.max(1, quantity - 1))}
              onIncrease={() => setQuantity(quantity + 1)}
            />
          </div>
          <div className="add-row">
            <button
              className="btn red-btn"
              disabled={!product.stock}
              onClick={() => {
                Array.from({ length: quantity }).forEach(() => addToBag(product));
                setAdded(true);
                setTimeout(() => setAdded(false), 1800);
              }}
            >
              {!product.stock ? "OUT OF STOCK" : added ? "ADDED TO BAG" : "ADD TO BAG"}{" "}
              <Icon name={added ? "check" : "bag"} />
            </button>
            <button className={`save-btn ${wished ? "active" : ""}`} onClick={toggleWish}>
              <Icon name="heart" />
            </button>
          </div>
          <div className="accordions">
            <button>
              PRODUCT DETAILS <b>+</b>
            </button>
            <button>
              DELIVERY & RETURNS <b>+</b>
            </button>
            <button>
              AUTHENTICITY GUARANTEE <b>+</b>
            </button>
          </div>
        </aside>
      </div>
    </main>
  );
}
