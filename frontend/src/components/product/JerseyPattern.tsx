// Họa tiết trên thân áo, vẽ bằng SVG
import type { DesignPattern } from '../../types/design.ts'

export function JerseyPattern({
  pattern,
  color,
  fadeId,
}: {
  pattern: DesignPattern
  color: string
  fadeId: string // id của dải màu chuyển, khai báo ở JerseyPreview
}) {
  switch (pattern) {
    case 'STRIPES':
      return [172, 248, 324, 400].map((x) => (
        <rect key={x} x={x} y="60" width="38" height="500" fill={color} />
      ))
    case 'PINSTRIPE':
      // Array.from tạo mảng 15 phần tử, i chạy từ 0 tới 14
      return Array.from({ length: 15 }, (_, i) => (
        <rect key={i} x={158 + i * 20} y="60" width="2" height="500" fill={color} opacity="0.55" />
      ))
    case 'BAND':
      return <rect x="140" y="232" width="320" height="58" fill={color} />
    case 'SASH':
      return <path d="M120 190 L190 130 L480 450 L480 540 Z" fill={color} />
    case 'CENTER':
      return <rect x="262" y="60" width="76" height="500" fill={color} />
    case 'FADE':
      return <rect x="140" y="60" width="320" height="500" fill={`url(#${fadeId})`} />
    case 'WAVES':
      return Array.from({ length: 12 }, (_, i) => (
        <path
          key={i}
          d={`M130 ${150 + i * 34} q42 -26 85 0 t85 0 t85 0 t85 0`}
          fill="none"
          stroke={color}
          strokeWidth="5"
          opacity="0.35"
        />
      ))
    default:
      return null // PLAIN: áo trơn
  }
}
