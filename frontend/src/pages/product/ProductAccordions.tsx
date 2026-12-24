// Các mục bấm vào để mở hoặc đóng ở cuối trang chi tiết
import { useState } from 'react'
import { FREE_DELIVERY_FROM } from '../../utils/cartTotals.ts'
import { formatPrice } from '../../utils/format.ts'
import type { Product } from '../../types/product.ts'

export function ProductAccordions({ product }: { product: Product }) {
  // Tiêu đề của mục đang mở. '' nghĩa là tất cả đều đóng
  const [openTitle, setOpenTitle] = useState('')

  const sections = [
    {
      title: 'PRODUCT DETAILS',
      text: `${product.club} · ${product.season} · ${product.kit}. ${product.description}`,
    },
    {
      title: 'DELIVERY & RETURNS',
      text: `Free delivery over ${formatPrice(FREE_DELIVERY_FROM)}. Easy 30-day returns.`,
    },
    {
      title: 'AUTHENTICITY GUARANTEE',
      text: 'Authentic jerseys. Global delivery.',
    },
  ]

  function toggle(title: string) {
    // Bấm lại mục đang mở thì đóng, bấm mục khác thì chuyển sang mục đó
    if (openTitle === title) {
      setOpenTitle('')
    } else {
      setOpenTitle(title)
    }
  }

  return (
    <div className="accordions">
      {sections.map((section) => {
        const isOpen = openTitle === section.title

        return (
          <div key={section.title}>
            <button aria-expanded={isOpen} onClick={() => toggle(section.title)}>
              {section.title} <b>{isOpen ? '−' : '+'}</b>
            </button>
            {isOpen && <p>{section.text}</p>}
          </div>
        )
      })}
    </div>
  )
}
