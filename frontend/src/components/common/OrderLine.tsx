// Một món trong đơn hàng, dùng ở trang đơn của khách và trang quản trị
import type { ReactNode } from 'react'
import type { OrderItem } from '../../types/order.ts'
import { formatPrice } from '../../utils/format.ts'
import { JerseyPreview } from '../product/JerseyPreview.tsx'

export function OrderLine({ item, children }: { item: OrderItem; children?: ReactNode }) {
  const name = item.customName ?? ''
  const number = item.customNumber ?? ''

  return (
    <article className="order-line">
      {/* Áo thiết kế riêng thì vẽ cả hai mặt */}
      {item.design && (
        <div className="order-design">
          <JerseyPreview look={item.design} />
          <JerseyPreview look={item.design} side="back" name={name} number={number} />
        </div>
      )}
      <div>
        <h3>{item.productName}</h3>
        <p>
          {item.versionType} · Size {item.size} · x{item.quantity}
          {(name || number) && ` · Print: ${name} ${number}`}
        </p>
        {item.design && (
          <p>
            {item.design.pattern} · Body {item.design.bodyColor} · Pattern {item.design.accentColor}{' '}
            · Sleeves {item.design.sleeveColor}
          </p>
        )}
        {children}
      </div>
      <b>{formatPrice(item.lineTotal)}</b>
    </article>
  )
}
