import { API_URL } from '../config/env.ts'

// Khuôn response chung của backend (common/api-response.ts)
type ApiResponse<T> = {
  status: boolean
  code: number
  data?: T
  message: string
}

export class ApiError extends Error {
  code: number

  constructor(code: number, message: string) {
    super(message)
    this.code = code
  }
}

// Gọi GET và trả về thẳng phần data
export async function apiGet<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`${API_URL}/v1/api${path}`, {
    credentials: 'include',
    signal,
  })
  const body = (await response.json()) as ApiResponse<T>

  if (!response.ok || !body.status) {
    throw new ApiError(response.status, body.message)
  }
  return body.data as T
}
