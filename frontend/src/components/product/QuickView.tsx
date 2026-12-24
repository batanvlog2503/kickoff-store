// Hộp xem nhanh
import { useEffect, useState } from 'react'
import type { Product, ProductOptions } from '../../types/product.ts'
import { useProductChoice } from '../../hooks/useProductChoice.ts'
import { formatPrice } from '../../utils/format.ts'
import { Icon } from '../common/Icon.tsx'
import { QuantityStepper } from '../common/QuantityStepper.tsx'
import { VersionPicker } from './VersionPicker.tsx'

export function QuickView({
  product,
  close,
  addToBag,
  fullDetails,
}: {
  product: Product;
  close: () => void;
  addToBag: (options: ProductOptions, quantity: number) => Promise<boolean>;
  fullDetails: () => void;
}) {
  const { version, size, variant, availableSizes, changeVersion, setSize } = useProductChoice(product);
  const canBuy = variant?.inStock === true;
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);
  // Hộp xem nhanh không có ô nhập tên và số in, nên hai giá trị này để trống
  async function handleAddToBag() {
    if (!variant) return;
    const success = await addToBag(
      { variantId: variant.id, customName: "", customNumber: "" },
      quantity,
    );
    setAdded(success);
  }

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
          <strong>{formatPrice(variant?.price ?? product.price)}</strong>
          <div className={`stock-line ${canBuy ? "" : "out"}`}>
            <i /> {canBuy ? "IN STOCK" : "OUT OF STOCK"}
          </div>
          <VersionPicker
            title="VERSION"
            versions={product.versions}
            value={version}
            onChange={changeVersion}
          />
          <div className="choice">
            <div>
              <b>SIZE</b>
              <span>{size}</span>
            </div>
            <div className="modal-sizes">
              {["S", "M", "L", "XL", "XXL"].map((item) => (
                <button
                  key={item}
                  disabled={!availableSizes.includes(item)}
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
              onIncrease={() => setQuantity(Math.min(10, quantity + 1))}
            />
            <button
              className="btn red-btn"
              disabled={!canBuy}
              onClick={() => void handleAddToBag()}
            >
              {!canBuy ? "OUT OF STOCK" : added ? "ADDED TO BAG" : "ADD TO BAG"}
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
