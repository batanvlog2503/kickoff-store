// Danh sách 100 mẫu áo, dùng chung cho seed.mjs và export-kits.mjs
// "AC Milan" -> "ac-milan"
export const toSlug = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-')

// 5 mẫu áo của một đội
export function getKits(team) {
  const [name, teamType, , , , competition, manufacturer, retroYear] = team
  const thirdKit = teamType === 'CLUB' ? ['Third', 'THIRD'] : ['Goalkeeper', 'GOALKEEPER']
  const kits = [
    { label: 'Home', kitType: 'HOME', year: 2025 },
    { label: 'Away', kitType: 'AWAY', year: 2025 },
    { label: thirdKit[0], kitType: thirdKit[1], year: 2025 },
    { label: 'Home', kitType: 'HOME', year: 2024 },
    { label: 'Retro Home', kitType: 'HOME', year: retroYear, retro: true },
  ]
  return kits.map((kit) => {
    const season = `${kit.year}-${kit.year + 1}`
    const fullName = `${name} ${kit.label} ${season}`
    return {
      ...kit,
      season,
      team: name,
      competition,
      name: fullName,
      slug: toSlug(fullName),
      // Chỉ ghi hãng cho mùa mới nhất, các mùa cũ để trống vì chưa kiểm chứng
      manufacturer: kit.year === 2025 ? manufacturer : null,
    }
  })
}
