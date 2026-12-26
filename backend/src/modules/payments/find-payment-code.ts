// Mã đơn có dạng KO + 6 số ngày + 6 ký tự, xem genOrderCode trong orders.service.ts
const PAYMENT_CODE_PATTERN = /KO\d{6}[0-9A-F]{6}/;

// Ngân hàng có thể thêm chữ, dấu cách hoặc đổi sang chữ thường,
// nên bỏ hết ký tự lạ rồi mới tìm mã đơn
export function findPaymentCode(content: string): string | null {
  const clean = content.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return clean.match(PAYMENT_CODE_PATTERN)?.[0] ?? null;
}
