// Hộp xem nhanh
import { useEffect, useState } from 'react'
import type { Product } from '../../types/product.ts'
import { Icon } from '../common/Icon.tsx'
import { QuantityStepper } from '../common/QuantityStepper.tsx'

export function QuickView({
  product,
  close,
  addToBag,
  fullDetails,
}: {
  product: Product;
  close: () => void;
  addToBag: (p: Product) => void;
  fullDetails: () => void;
}) {
  const [version, setVersion] = useState<Product["version"]>(product.version);
  const [size, setSize] = useState(product.sizes.includes("M") ? "M" : product.sizes[0]);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={close}>
      <div
        className="quick-modal"
        role="dialog"
        aria-modal="true"
        aria-label={`Quick view ${product.name}`}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button className="modal-close" onClick={close} aria-label="Close quick view">
          <Icon name="close" />
        </button>
        <div className="modal-image">
          <img src={product.image} alt={product.name} />
          {product.tag && <span className="tag">{product.tag}</span>}
        </div>
        <div className="modal-content">
          <span className="kicker red">QUICK VIEW</span>
          <h2>{product.name}</h2>
          <p>
            {product.club} · {product.season}
          </p>
          <strong>${product.price}</strong>
          <div className={`stock-line ${product.stock ? "" : "out"}`}>
            <i /> {product.stock ? "IN STOCK" : "OUT OF STOCK"}
          </div>
          <div className="choice">
            <div>
              <b>VERSION</b>
              <span>{version}</span>
            </div>
            <div className="segmented">
              {(["FAN", "PLAYER", "RETRO"] as Product["version"][]).map((item) => (
                <button
                  key={item}
                  className={version === item ? "active" : ""}
                  onClick={() => setVersion(item)}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
          <div className="choice">
            <div>
              <b>SIZE</b>
              <span>{size}</span>
            </div>
            <div className="modal-sizes">
              {["S", "M", "L", "XL", "XXL"].map((item) => (
                <button
                  key={item}
                  disabled={!product.sizes.includes(item)}
                  className={size === item ? "active" : ""}
                  onClick={() => setSize(item)}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
          <div className="modal-buy">
            <QuantityStepper
              value={quantity}
              onDecrease={() => setQuantity(Math.max(1, quantity - 1))}
              onIncrease={() => setQuantity(quantity + 1)}
            />
            <button
              className="btn red-btn"
              disabled={!product.stock}
              onClick={() => {
                Array.from({ length: quantity }).forEach(() => addToBag(product));
                setAdded(true);
              }}
            >
              {!product.stock ? "OUT OF STOCK" : added ? "ADDED TO BAG" : "ADD TO BAG"}
              <Icon name={added ? "check" : "bag"} />
            </button>
          </div>
          <button className="full-details" onClick={fullDetails}>
            VIEW FULL DETAILS <Icon name="arrow" size={17} />
          </button>
        </div>
      </div>
    </div>
  );
}
