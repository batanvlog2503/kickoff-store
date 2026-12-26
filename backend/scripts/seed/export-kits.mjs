// Ghi màu và họa tiết của mọi mẫu áo ra tools/jersey-3d/kits.json để Blender chụp ảnh.
// Chạy trong backend/: node scripts/seed/export-kits.mjs
import { writeFile } from 'node:fs/promises'
import { teams } from './data.mjs'
import { teamColors } from './colors.mjs'
import { getKits } from './kits.mjs'

const kits = teams.flatMap(getKits).map((kit) => {
  const [home, away, third] = teamColors[kit.team]
  return {
    slug: kit.slug,
    colors: { HOME: home, AWAY: away }[kit.kitType] ?? third,
    retro: Boolean(kit.retro),
    lastSeason: kit.year === 2024,
    number: kit.kitType === 'GOALKEEPER' ? 1 : 10,
  }
})
// Áo nền của trang tự thiết kế
kits.push({
  slug: 'ao-thiet-ke-rieng',
  colors: ['#111111', '#e21b2d', '#e21b2d', 'sash'],
  retro: false,
  lastSeason: false,
  number: 10,
})

await writeFile('../tools/jersey-3d/kits.json', JSON.stringify(kits, null, 1))
console.log(`Đã ghi ${kits.length} mẫu áo`)
