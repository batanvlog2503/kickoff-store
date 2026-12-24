// "Áo Đội tuyển Việt Nam" -> "ao-doi-tuyen-viet-nam", dùng làm đường dẫn
export function toSlug(text: string) {
  return text
    .toLowerCase()
    .replaceAll('đ', 'd')
    .normalize('NFD') // tách dấu ra khỏi chữ: "á" thành "a" và dấu sắc
    .replace(/[\u0300-\u036f]/g, '') // bỏ các dấu vừa tách
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}
