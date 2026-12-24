// Vẽ áo từ màu và họa tiết. Dùng ở trang thiết kế, giỏ hàng và đơn hàng.
// Hình dáng áo giống file backend/scripts/seed/jersey.mjs
import { useId } from 'react'
import type { DesignLook } from '../../types/design.ts'
import { JerseyPattern } from './JerseyPattern.tsx'

const FRONT_NECK = 'C228 158 372 158 388 84'
const BACK_NECK = 'C238 108 362 108 388 84'
const SIDES =
  'L450 107 C444 150 440 190 438 235 C435 335 439 435 446 532 C350 550 250 550 154 532 C161 435 165 335 162 235 C160 190 156 150 150 107 Z'
const SLEEVE = 'M152 106 C106 128 76 194 50 270 C74 290 104 302 134 306 L163 238 C161 190 157 148 152 106 Z'
const CUFF = 'M50 270 C74 290 104 302 134 306 L140 291 C110 286 82 275 57 256 Z'

// Màu "#rrggbb" sáng hay tối. Mắt người thấy xanh lá sáng nhất nên nó được tính nhiều nhất
function isLight(color: string) {
  const [red, green, blue] = [1, 3, 5].map((start) => parseInt(color.slice(start, start + 2), 16))
  return red * 0.3 + green * 0.59 + blue * 0.11 > 140
}

export function JerseyPreview({
  look,
  side = 'front',
  name = '',
  number = '',
}: {
  look: DesignLook
  side?: 'front' | 'back'
  name?: string
  number?: string
}) {
  // Một trang có nhiều áo, mỗi áo cần id riêng để không lấy nhầm màu của nhau
  const id = useId()
  const neck = side === 'front' ? FRONT_NECK : BACK_NECK
  const body = `M212 84 ${neck} ${SIDES}`

  // Chữ in trắng hoặc đen, có viền ngược màu, nên áo màu gì cũng đọc được
  const light = isLight(look.bodyColor)
  const printStyle = {
    textAnchor: 'middle',
    fontFamily: 'Barlow Condensed, Arial Narrow, sans-serif',
    fontWeight: 800,
    fill: light ? '#151515' : '#ffffff',
    stroke: light ? '#ffffff' : '#151515',
    paintOrder: 'stroke',
  } as const

  const sleeve = (
    <>
      <path d={SLEEVE} fill={look.sleeveColor} />
      <path d={CUFF} fill={look.accentColor} />
      <path d={SLEEVE} fill={`url(#${id}-shade)`} />
    </>
  )

  return (
    <svg className="jersey-preview" viewBox="0 0 600 600" role="img" aria-label={`Jersey ${side}`}>
      <defs>
        <clipPath id={`${id}-body`}>
          <path d={body} />
        </clipPath>
        <linearGradient id={`${id}-shade`}>
          <stop offset="0" stopColor="#000" stopOpacity="0.22" />
          <stop offset="0.25" stopColor="#fff" stopOpacity="0.08" />
          <stop offset="0.6" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.2" />
        </linearGradient>
        <linearGradient id={`${id}-fade`} x2="0" y2="1">
          <stop offset="0.25" stopColor={look.accentColor} stopOpacity="0" />
          <stop offset="1" stopColor={look.accentColor} stopOpacity="0.85" />
        </linearGradient>
      </defs>

      {/* Lòng cổ áo, chỉ nhìn thấy từ phía trước */}
      {side === 'front' && (
        <path d="M212 84 C238 104 362 104 388 84 C372 158 228 158 212 84 Z" fill="#0006" />
      )}

      {/* Tay phải là tay trái lật ngược lại */}
      {sleeve}
      <g transform="translate(600) scale(-1 1)">{sleeve}</g>

      {/* clipPath cắt họa tiết theo hình thân áo */}
      <g clipPath={`url(#${id}-body)`}>
        <rect width="600" height="600" fill={look.bodyColor} />
        <JerseyPattern pattern={look.pattern} color={look.accentColor} fadeId={`${id}-fade`} />
        <rect width="600" height="600" fill={`url(#${id}-shade)`} />
      </g>
      <path d={body} fill="none" stroke="#0003" strokeWidth="2" />
      <path
        d={`M212 84 ${neck}`}
        fill="none"
        stroke={look.accentColor}
        strokeWidth="13"
        strokeLinecap="round"
      />

      {side === 'back' && (
        <>
          {/* Tên dài thì chữ nhỏ lại cho vừa lưng áo */}
          <text x="300" y="195" fontSize={Math.min(56, 480 / name.length)} strokeWidth="6" {...printStyle}>
            {name}
          </text>
          <text x="300" y="385" fontSize={number.length > 2 ? 150 : 190} strokeWidth="12" {...printStyle}>
            {number}
          </text>
        </>
      )}
    </svg>
  )
}
