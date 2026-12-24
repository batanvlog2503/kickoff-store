// Vẽ áo đấu bằng SVG (hình vẽ viết bằng chữ, trình duyệt tự vẽ ra)
// Chỉ dùng màu và họa tiết, không có logo đội hay hãng

// Mỗi áo: [màu thân, màu phụ, màu tay áo, họa tiết]
// Thứ tự trong mỗi đội: sân nhà, sân khách, áo thứ ba (đội tuyển: áo thủ môn)
export const teamColors = {
  Arsenal: [['#d7141f', '#ffffff', '#ffffff', 'plain'], ['#f2d64b', '#1c2c5b', '#f2d64b', 'pinstripe'], ['#1b2a41', '#7fd1c7', '#1b2a41', 'waves']],
  Chelsea: [['#1b49a5', '#ffffff', '#1b49a5', 'pinstripe'], ['#f4f1e6', '#1b49a5', '#f4f1e6', 'band'], ['#15171c', '#e8663c', '#15171c', 'waves']],
  Liverpool: [['#c0102a', '#f4d8a8', '#c0102a', 'pinstripe'], ['#f5f3ec', '#c0102a', '#f5f3ec', 'plain'], ['#13816d', '#f5f3ec', '#13816d', 'waves']],
  'Manchester City': [['#79b7e3', '#ffffff', '#79b7e3', 'plain'], ['#ffffff', '#79b7e3', '#ffffff', 'sash'], ['#14213d', '#d6f04a', '#14213d', 'pinstripe']],
  'Manchester United': [['#cf1020', '#141414', '#cf1020', 'fade'], ['#f7f7f7', '#8f7fc4', '#f7f7f7', 'waves'], ['#16181d', '#e3c04b', '#16181d', 'plain']],
  'Real Madrid': [['#fdfdfd', '#c9a24a', '#fdfdfd', 'plain'], ['#1d2f6f', '#cfd6ee', '#1d2f6f', 'waves'], ['#8a93a3', '#1b1e26', '#8a93a3', 'pinstripe']],
  Barcelona: [['#1c3f94', '#a5123f', '#1c3f94', 'stripes'], ['#f1e2b6', '#1c3f94', '#f1e2b6', 'sash'], ['#f0603f', '#1a1a1a', '#f0603f', 'fade']],
  'Atletico Madrid': [['#ffffff', '#c8202f', '#c8202f', 'stripes'], ['#18294d', '#c8202f', '#18294d', 'band'], ['#7cc4de', '#18294d', '#7cc4de', 'plain']],
  'Bayern Munich': [['#d20f2d', '#a30b22', '#d20f2d', 'stripes'], ['#ffffff', '#d20f2d', '#ffffff', 'pinstripe'], ['#1d1f24', '#e6c04f', '#1d1f24', 'waves']],
  'Borussia Dortmund': [['#fbe122', '#141414', '#141414', 'plain'], ['#17181c', '#fbe122', '#17181c', 'stripes'], ['#e9e9e6', '#fbe122', '#e9e9e6', 'band']],
  Juventus: [['#ffffff', '#151515', '#ffffff', 'stripes'], ['#1f3c88', '#f3d250', '#1f3c88', 'plain'], ['#f2a7be', '#151515', '#f2a7be', 'plain']],
  'Inter Milan': [['#1560bd', '#121212', '#1560bd', 'stripes'], ['#ffffff', '#1560bd', '#ffffff', 'sash'], ['#ef7b22', '#121212', '#ef7b22', 'waves']],
  'AC Milan': [['#c8102e', '#121212', '#c8102e', 'stripes'], ['#ffffff', '#c8102e', '#ffffff', 'band'], ['#e9d36c', '#121212', '#e9d36c', 'fade']],
  'Paris Saint-Germain': [['#14224a', '#d3172e', '#14224a', 'center'], ['#ffffff', '#14224a', '#ffffff', 'center'], ['#d3172e', '#14224a', '#d3172e', 'waves']],
  Brazil: [['#f8d61c', '#1a8a45', '#f8d61c', 'plain'], ['#1d4fa0', '#f8d61c', '#1d4fa0', 'waves'], ['#1a8a45', '#ffffff', '#1a8a45', 'fade']],
  Argentina: [['#ffffff', '#7db9e8', '#ffffff', 'stripes'], ['#26336b', '#7db9e8', '#26336b', 'waves'], ['#41a35a', '#17191d', '#41a35a', 'fade']],
  France: [['#1b2f6b', '#ffffff', '#1b2f6b', 'plain'], ['#ffffff', '#d9263a', '#ffffff', 'pinstripe'], ['#efc636', '#1b2f6b', '#efc636', 'fade']],
  Germany: [['#ffffff', '#161616', '#ffffff', 'band'], ['#7a2a6b', '#e05a9c', '#7a2a6b', 'fade'], ['#2f9d8f', '#161616', '#2f9d8f', 'waves']],
  Italy: [['#1f5fb8', '#ffffff', '#1f5fb8', 'plain'], ['#ffffff', '#1f5fb8', '#ffffff', 'sash'], ['#8b8f98', '#1c1d21', '#8b8f98', 'fade']],
  Spain: [['#c8102e', '#f5c518', '#c8102e', 'plain'], ['#f6efc9', '#c8102e', '#f6efc9', 'pinstripe'], ['#2c8a57', '#f5c518', '#2c8a57', 'waves']],
}

// Hình dạng áo trong khung 600 x 600
const BODY_FRONT = 'M212 84 C228 158 372 158 388 84 L450 107 C444 150 440 190 438 235 C435 335 439 435 446 532 C350 550 250 550 154 532 C161 435 165 335 162 235 C160 190 156 150 150 107 Z'
const BODY_BACK = BODY_FRONT.replace('C228 158 372 158 388 84', 'C238 108 362 108 388 84')
const SLEEVE = 'M152 106 C106 128 76 194 50 270 C74 290 104 302 134 306 L163 238 C161 190 157 148 152 106 Z'
const CUFF = 'M50 270 C74 290 104 302 134 306 L140 291 C110 286 82 275 57 256 Z'

// Lặp lại một hình nhiều lần, ví dụ các sọc dọc
const repeat = (count, draw) => Array.from({ length: count }, (_, i) => draw(i)).join('')

function drawPattern(pattern, color) {
  switch (pattern) {
    case 'stripes':
      return repeat(4, (i) => `<rect x="${172 + i * 76}" y="60" width="38" height="500" fill="${color}"/>`)
    case 'pinstripe':
      return repeat(15, (i) => `<rect x="${158 + i * 20}" y="60" width="2" height="500" fill="${color}" opacity=".55"/>`)
    case 'band':
      return `<rect x="140" y="232" width="320" height="58" fill="${color}"/>`
    case 'sash':
      return `<path d="M120 190 L190 130 L480 450 L480 540 Z" fill="${color}"/>`
    case 'center':
      return `<rect x="262" y="60" width="76" height="500" fill="${color}"/>`
    case 'fade':
      return `<rect x="140" y="60" width="320" height="500" fill="url(#fade)"/>`
    case 'waves':
      return repeat(12, (i) => `<path d="M130 ${150 + i * 34} q42 -26 85 0 t85 0 t85 0 t85 0" fill="none" stroke="${color}" stroke-width="5" opacity=".35"/>`)
    default:
      return ''
  }
}

// Màu "#rrggbb" sáng hay tối
function isLight(color) {
  const [red, green, blue] = [1, 3, 5].map((start) => parseInt(color.slice(start, start + 2), 16))
  return red * 0.3 + green * 0.59 + blue * 0.11 > 140
}

// Áo nhiều họa tiết thì in số trắng/đen có viền ngược màu để luôn đọc được
function getNumberColors(body, accent, pattern) {
  const isBusy = ['stripes', 'center', 'band', 'sash', 'fade'].includes(pattern)
  if (!isBusy) return [accent, body]
  return isLight(body) ? ['#151515', '#ffffff'] : ['#ffffff', '#151515']
}

// side: 'front' hoặc 'back'
// retro: thêm cổ bẻ và phủ tông màu cũ
// lastSeason: thêm viền gấu và sọc hông để khác áo mùa mới
export function drawJersey([body, accent, sleeve, pattern], { side = 'front', retro = false, lastSeason = false, number = 10 } = {}) {
  const shape = side === 'front' ? BODY_FRONT : BODY_BACK
  const neck = side === 'front' ? 'M212 84 C228 158 372 158 388 84' : 'M212 84 C238 108 362 108 388 84'
  const [numberColor, numberOutline] = getNumberColors(body, accent, pattern)
  const trim = lastSeason
    ? `<path d="M150 240 h22 l-8 310 h-24 Z M450 240 h-22 l8 310 h24 Z" fill="${accent}"/><rect x="140" y="508" width="320" height="14" fill="${accent}"/>`
    : ''
  const oneSleeve = `<path d="${SLEEVE}" fill="${sleeve}"/><path d="${CUFF}" fill="${accent}"/><path d="${SLEEVE}" fill="url(#shade)"/>`

  const collar = retro && side === 'front'
    ? `<path d="M212 84 L236 72 L300 134 L268 178 Z M388 84 L364 72 L300 134 L332 178 Z" fill="${accent}" stroke="#0002" stroke-width="2"/>`
    : `<path d="${neck}" fill="none" stroke="${accent}" stroke-width="13" stroke-linecap="round"/>`

  const backNumber = side === 'back'
    ? `<text x="300" y="368" text-anchor="middle" font-family="Arial Narrow, Arial, sans-serif" font-weight="800" font-size="190" fill="${numberColor}" stroke="${numberOutline}" stroke-width="14" paint-order="stroke">${number}</text>`
    : ''

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="900" height="900">
<defs>
<clipPath id="body"><path d="${shape}"/></clipPath>
<linearGradient id="shade" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".22"/><stop offset=".25" stop-color="#fff" stop-opacity=".08"/><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".2"/></linearGradient>
<linearGradient id="fade" x1="0" x2="0" y1="0" y2="1"><stop offset=".25" stop-color="${accent}" stop-opacity="0"/><stop offset="1" stop-color="${accent}" stop-opacity=".85"/></linearGradient>
</defs>
<rect width="600" height="600" fill="#e9e9e5"/>
<ellipse cx="300" cy="556" rx="170" ry="12" fill="#000" opacity=".12"/>
${side === 'front' ? '<path d="M212 84 C238 104 362 104 388 84 C372 158 228 158 212 84 Z" fill="#0006"/>' : ''}
${oneSleeve}<g transform="translate(600) scale(-1 1)">${oneSleeve}</g>
<g clip-path="url(#body)"><rect width="600" height="600" fill="${body}"/>${drawPattern(pattern, accent)}${trim}
<path d="M205 260 C230 350 214 450 236 545 M392 270 C372 360 388 450 366 545" fill="none" stroke="#000" stroke-width="14" opacity=".06"/>
<rect width="600" height="600" fill="url(#shade)"/>${retro ? '<rect width="600" height="600" fill="#b98a3a" opacity=".14"/>' : ''}</g>
<path d="${shape}" fill="none" stroke="#0003" stroke-width="2"/>
${collar}${backNumber}
</svg>`
}
