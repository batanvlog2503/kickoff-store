// Các lựa chọn của bộ lọc và sắp xếp
export const filterGroups = [
  {
    key: "category",
    title: "BY CATEGORY",
    options: [
      "Club Jerseys",
      "National Teams",
      "Retro Jerseys",
      "Legend Jerseys",
      "Custom Jerseys",
    ],
  },
  {
    key: "club",
    title: "BY CLUB",
    options: [
      "Manchester United",
      "Real Madrid",
      "Barcelona",
      "Liverpool",
      "Arsenal",
      "PSG",
      "Bayern Munich",
      "Other Clubs",
    ],
  },
  {
    key: "season",
    title: "BY SEASON",
    options: ["2026/27", "2025/26", "2024/25", "2023/24", "Historical Seasons"],
  },
  { key: "kit", title: "JERSEY TYPE", options: ["Home", "Away", "Third Kit"] },
  {
    key: "version",
    title: "BY VERSION",
    options: ["FAN Version", "PLAYER Version", "RETRO Version", "CUSTOM Version"],
  },
  { key: "size", title: "BY SIZE", options: ["S", "M", "L", "XL", "XXL"] },
  { key: "availability", title: "AVAILABILITY", options: ["In Stock", "Out of Stock"] },
];

export const sortOptions = [
  "Featured",
  "Newest Arrivals",
  "Price: Low to High",
  "Price: High to Low",
  "Best Selling",
];
