// Giữ thông tin phiên đăng nhập và tự làm mới khi access token hết hạn
import { API_URL } from '../config/env.ts'

const CSRF_KEY = 'kickoff_csrf'

// Access token chỉ nằm trong bộ nhớ, F5 là mất. Lưu vào localStorage thì
// một đoạn script lạ chạy được trên trang cũng đọc được nó
let accessToken = ''

export type LoginResult = { accessToken: string; csrfToken: string }

export const getAccessToken = () => accessToken

// Từng đăng nhập trên trình duyệt này chưa. Refresh token nằm trong cookie HttpOnly
// nên JavaScript không thấy, chỉ biết qua csrf token đi kèm
export const hasSession = () => localStorage.getItem(CSRF_KEY) !== null

export function saveSession(result: LoginResult) {
  accessToken = result.accessToken
  localStorage.setItem(CSRF_KEY, result.csrfToken)
}

export function clearSession() {
  accessToken = ''
  localStorage.removeItem(CSRF_KEY)
}

let refreshing: Promise<boolean> | null = null

// Xin access token mới. Mỗi refresh token chỉ dùng được một lần, nên nhiều request
// cùng hết hạn phải chờ chung một lần làm mới, không được gọi riêng
export function refreshSession(): Promise<boolean> {
  if (!refreshing) {
    refreshing = sendRefresh().finally(() => {
      refreshing = null
    })
  }
  return refreshing
}

async function sendRefresh(): Promise<boolean> {
  const csrfToken = localStorage.getItem(CSRF_KEY)
  if (!csrfToken) return false

  let response: Response
  try {
    response = await fetch(`${API_URL}/v1/api/auth/refresh`, {
      method: 'POST',
      credentials: 'include', // gửi kèm cookie
      headers: { 'x-csrf-token': csrfToken },
    })
  } catch {
    return false // mất mạng thì giữ phiên lại, lần sau thử tiếp
  }

  if (response.ok) {
    const result = (await response.json()) as { data: LoginResult }
    saveSession(result.data)
    return true
  }
  // Phiên đã hết hạn hoặc bị thu hồi
  if (response.status === 401) clearSession()
  return false
}
