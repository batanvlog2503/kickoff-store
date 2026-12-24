// Dữ liệu gốc để sinh ra 100 sản phẩm: 20 đội x 5 mẫu áo

// [tên, loại đội, quốc gia, thành phố, năm thành lập, slug giải đấu, hãng áo hiện tại, năm bắt đầu mùa retro]
export const teams = [
  ['Arsenal', 'CLUB', 'England', 'London', 1886, 'premier-league', 'Adidas', 2003],
  ['Chelsea', 'CLUB', 'England', 'London', 1905, 'premier-league', 'Nike', 2011],
  ['Liverpool', 'CLUB', 'England', 'Liverpool', 1892, 'premier-league', 'Adidas', 2004],
  ['Manchester City', 'CLUB', 'England', 'Manchester', 1880, 'premier-league', 'Puma', 2011],
  ['Manchester United', 'CLUB', 'England', 'Manchester', 1878, 'premier-league', 'Adidas', 1998],
  ['Real Madrid', 'CLUB', 'Spain', 'Madrid', 1902, 'la-liga', 'Adidas', 2001],
  ['Barcelona', 'CLUB', 'Spain', 'Barcelona', 1899, 'la-liga', 'Nike', 2008],
  ['Atletico Madrid', 'CLUB', 'Spain', 'Madrid', 1903, 'la-liga', 'Nike', 2013],
  ['Bayern Munich', 'CLUB', 'Germany', 'Munich', 1900, 'bundesliga', 'Adidas', 2012],
  ['Borussia Dortmund', 'CLUB', 'Germany', 'Dortmund', 1909, 'bundesliga', 'Puma', 1996],
  ['Juventus', 'CLUB', 'Italy', 'Turin', 1897, 'serie-a', 'Adidas', 1995],
  ['Inter Milan', 'CLUB', 'Italy', 'Milan', 1908, 'serie-a', 'Nike', 2009],
  ['AC Milan', 'CLUB', 'Italy', 'Milan', 1899, 'serie-a', 'Puma', 2006],
  ['Paris Saint-Germain', 'CLUB', 'France', 'Paris', 1970, 'ligue-1', 'Nike', 1995],
  ['Brazil', 'NATIONAL', 'Brazil', null, null, 'world-cup', 'Nike', 2002],
  ['Argentina', 'NATIONAL', 'Argentina', null, null, 'world-cup', 'Adidas', 1986],
  ['France', 'NATIONAL', 'France', null, null, 'world-cup', 'Nike', 1998],
  ['Germany', 'NATIONAL', 'Germany', null, null, 'world-cup', 'Adidas', 1990],
  ['Italy', 'NATIONAL', 'Italy', null, null, 'world-cup', 'Adidas', 2006],
  ['Spain', 'NATIONAL', 'Spain', null, null, 'world-cup', 'Adidas', 2010],
]

// [slug, tên, quốc gia, loại giải]
export const competitions = [
  ['premier-league', 'Premier League', 'England', 'LEAGUE'],
  ['la-liga', 'La Liga', 'Spain', 'LEAGUE'],
  ['bundesliga', 'Bundesliga', 'Germany', 'LEAGUE'],
  ['serie-a', 'Serie A', 'Italy', 'LEAGUE'],
  ['ligue-1', 'Ligue 1', 'France', 'LEAGUE'],
  ['world-cup', 'FIFA World Cup', null, 'INTERNATIONAL'],
]
