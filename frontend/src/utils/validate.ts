// Các hàm kiểm tra dùng chung cho form
export function isEmail(value: string) {
  // có chữ trước @, sau @ và sau dấu chấm
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
}

export function isEmpty(value: string) {
  return value.trim() === ''
}
