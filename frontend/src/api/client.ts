import { API_URL } from '../config/env.ts'
import { ApiError } from './errors.ts'
import type { FieldErrors } from './errors.ts'

// Khuôn response chung của backend (common/api-response.ts)
type ApiResponse<T> = {
  status: boolean
  code: number
  data?: T
  errors?: FieldErrors | null
  message: string
}

// Hàm gọi API chung: thành công thì trả về data, thất bại thì ném ApiError
async function request<T>(method: string, path: string, body?: unknown, signal?: AbortSignal): Promise<T> {
  const options: RequestInit = { method, credentials: 'include', signal }
  if (body !== undefined) {
    options.headers = { 'Content-Type': 'application/json' }
    options.body = JSON.stringify(body)
  }

  // Bước 1: gửi request
  let response: Response
  try {
    response = await fetch(`${API_URL}/v1/api${path}`, options)
  } catch (error) {
    // Request bị hủy chủ động thì giữ nguyên, không coi là lỗi mạng
    if (signal?.aborted) throw error
    throw new ApiError(0, 'Không kết nối được máy chủ, vui lòng kiểm tra mạng.')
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

export const apiGet = <T>(path: string, signal?: AbortSignal) => request<T>('GET', path, undefined, signal)
export const apiPost = <T>(path: string, body?: unknown) => request<T>('POST', path, body)
export const apiPut = <T>(path: string, body?: unknown) => request<T>('PUT', path, body)
export const apiPatch = <T>(path: string, body?: unknown) => request<T>('PATCH', path, body)
export const apiDelete = <T>(path: string) => request<T>('DELETE', path)
