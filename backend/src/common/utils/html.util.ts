const SPECIAL_CHARS: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

// Chữ do người dùng nhập phải đi qua hàm này trước khi đưa vào email,
// nếu không họ có thể chèn link hoặc hình giả vào thư của cửa hàng
export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (char) => SPECIAL_CHARS[char]);
}
