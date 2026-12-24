export type DesignPattern =
  | 'PLAIN'
  | 'STRIPES'
  | 'PINSTRIPE'
  | 'BAND'
  | 'SASH'
  | 'CENTER'
  | 'FADE'
  | 'WAVES'

// Phần cần để vẽ áo
export type DesignLook = {
  pattern: DesignPattern
  bodyColor: string // dạng #rrggbb
  accentColor: string // màu họa tiết, cổ áo và viền tay
  sleeveColor: string
}

// Nội dung form thiết kế
export type DesignInput = DesignLook & {
  designName: string
  customName: string
  customNumber: string
}

// Thiết kế đã lưu ở backend
export type Design = DesignInput & { id: string }
