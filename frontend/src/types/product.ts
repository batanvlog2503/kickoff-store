// Kiểu dữ liệu của giao diện demo (khác kiểu API trong src/api)
export type Product = {
  id: number;
  name: string;
  club: string;
  season: string;
  price: number;
  image: string;
  hover: string;
  tag?: string;
  category: "Club Jerseys" | "National Teams" | "Retro Jerseys" | "Legend Jerseys";
  kit: "Home" | "Away" | "Third Kit";
  version: "FAN" | "PLAYER" | "RETRO";
  sizes: string[];
  stock: boolean;
  player?: string;
  newest?: boolean;
  sold: number;
};

export type CartItem = { product: Product; qty: number }
