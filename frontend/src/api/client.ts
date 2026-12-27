import { API_URL } from '../config/env.ts'
import { ApiError } from './errors.ts'
import type { FieldErrors } from './errors.ts'
import { trackLoading } from '../utils/loadingStatus.ts'
import { getAccessToken, refreshSession } from './session.ts'

// Khuôn response chung của backend (common/api-response.ts)
type ApiResponse<T> = {
  status: boolean
  code: number
  data?: T
  errors?: FieldErrors | null
  message: string
}

// Gửi một request, tự kèm access token nếu đã đăng nhập
async function send(
  method: string,
  path: string,
  body?: unknown,
  signal?: AbortSignal,
  extraHeaders?: Record<string, string>,
) {
  const headers: Record<string, string> = { ...extraHeaders }
  const token = getAccessToken()
  if (token) headers.Authorization = `Bearer ${token}`

  const options: RequestInit = { method, credentials: 'include', signal, headers }
  if (body instanceof FormData) {
    // Gửi file: trình duyệt tự đặt Content-Type
    options.body = body
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    options.body = JSON.stringify(body)
  }

  try {
    return await fetch(`${API_URL}/v1/api${path}`, options)
  } catch (error) {
    // Request bị hủy chủ động thì giữ nguyên, không coi là lỗi mạng
    if (signal?.aborted) throw error
    throw new ApiError(0, 'Không kết nối được máy chủ, vui lòng kiểm tra mạng.')
  }
}

// Hàm gọi API chung: thành công thì trả về data, thất bại thì ném ApiError
async function sendAndRead<T>(
  method: string,
  path: string,
  body?: unknown,
  signal?: AbortSignal,
  extraHeaders?: Record<string, string>,
): Promise<T> {
  // Bước 1: gửi request. Token hết hạn (401) thì làm mới rồi gửi lại đúng một lần
  let response = await send(method, path, body, signal, extraHeaders)
  if (response.status === 401 && getAccessToken() && (await refreshSession())) {
    response = await send(method, path, body, signal, extraHeaders)
  }

  // Bước 2: đọc JSON
  let result: ApiResponse<T>
  try {
    result = (await response.json()) as ApiResponse<T>
  } catch {
    throw new ApiError(response.status, 'Máy chủ trả về dữ liệu không hợp lệ.')
  }

  // Bước 3: backend báo lỗi
  if (!response.ok || !result.status) {
    throw new ApiError(response.status, result.message, result.errors ?? null)
  }

  return result.data as T
}

// Như trên, kèm vạch đỏ đang tải ở đầu trang
const request = <T>(method: string, path: string, body?: unknown, signal?: AbortSignal) =>
  trackLoading(sendAndRead<T>(method, path, body, signal))

export const apiGet = <T>(path: string, signal?: AbortSignal) => request<T>('GET', path, undefined, signal)
export const apiPost = <T>(path: string, body?: unknown) => request<T>('POST', path, body)

// Như apiPost, kèm mã của lần gửi này. Gửi lại cùng mã thì backend trả kết quả cũ, không làm lần nữa
export const apiPostOnce = <T>(path: string, body: unknown, idempotencyKey: string) =>
  trackLoading(
    sendAndRead<T>('POST', path, body, undefined, { 'Idempotency-Key': idempotencyKey }),
  )

export const apiPut = <T>(path: string, body?: unknown) => request<T>('PUT', path, body)
export const apiPatch = <T>(path: string, body?: unknown) => request<T>('PATCH', path, body)
export const apiDelete = <T>(path: string) => request<T>('DELETE', path)

// Không hiện vạch đỏ: dùng cho việc tự hỏi lại vài giây một lần, nếu không vạch đỏ cứ nháy mãi
export const apiGetQuiet = <T>(path: string) => sendAndRead<T>('GET', path)
export const apiPostQuiet = <T>(path: string) => sendAndRead<T>('POST', path)
