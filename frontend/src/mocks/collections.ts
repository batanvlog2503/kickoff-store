// Bộ sưu tập ở trang chủ
import { products } from './products.ts'

export const collections = [
  { title: "LATEST JERSEYS", label: "THE NEW SEASON", image: products[0].hover },
  { title: "RETRO COLLECTION", label: "ICONS NEVER FADE", image: products[2].hover },
  { title: "NATIONAL TEAMS", label: "REPRESENT YOUR COLORS", image: products[4].hover },
  {
    title: "CUSTOM JERSEYS",
    label: "MAKE IT YOURS",
    image:
      "https://images.unsplash.com/photo-1781863075870-b13ed7323dda?auto=format&fit=crop&w=1100&q=85",
  },
];
