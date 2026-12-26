// Đổi chuỗi User-Agent dài dòng thành tên dễ đọc, ví dụ "Chrome trên Windows".
// Chỉ trả về các tên có sẵn dưới đây, không chép chữ của người dùng vào email
export function getDeviceName(userAgent = ''): string {
  return `${getBrowser(userAgent)} trên ${getSystem(userAgent)}`;
}

// Thứ tự quan trọng: Edge và Chrome đều có chữ "Safari", Edge còn có cả chữ "Chrome"
function getBrowser(userAgent: string): string {
  if (userAgent.includes('Edg/')) return 'Edge';
  if (userAgent.includes('Firefox/')) return 'Firefox';
  if (userAgent.includes('Chrome/')) return 'Chrome';
  if (userAgent.includes('Safari/')) return 'Safari';
  return 'Trình duyệt khác';
}

// Android có chữ "Linux", iPhone có chữ "Mac OS" nên phải xét trước
function getSystem(userAgent: string): string {
  if (userAgent.includes('Android')) return 'Android';
  if (userAgent.includes('iPhone')) return 'iPhone';
  if (userAgent.includes('Windows')) return 'Windows';
  if (userAgent.includes('Mac OS')) return 'macOS';
  if (userAgent.includes('Linux')) return 'Linux';
  return 'thiết bị khác';
}
