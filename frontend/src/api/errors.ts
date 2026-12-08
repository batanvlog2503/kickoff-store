// Mọi lỗi khi gọi API đều có cùng 4 trường: status, code, message, errors

// Lỗi của từng ô nhập, ví dụ: { email: ['email must be an email'] }
export type FieldErrors = Record<string, string[]>

export type ApiFailure = {
  status: false
  code: number // mã HTTP, 0 nghĩa là không kết nối được
  message: string // một câu để hiện cho người dùng
  errors: FieldErrors | null // chỉ có khi dữ liệu nhập sai
}

// Lỗi được ném ra từ client.ts, giữ nguyên những gì backend gửi về
export class ApiError extends Error {
  status = false as const
  code: number
  errors: FieldErrors | null

  constructor(code: number, message: string, errors: FieldErrors | null = null) {
    super(message)
    this.code = code
    this.errors = errors
  }
}

// Dùng trong catch: đổi lỗi bất kỳ thành ApiFailure
export function getError(error: unknown): ApiFailure {
  // Không phải lỗi từ API, thường là lỗi code
  if (!(error instanceof ApiError)) {
    console.error(error)
    return { status: false, code: 0, message: 'Có lỗi xảy ra, vui lòng thử lại.', errors: null }
  }

  let message = error.message

  if (error.errors) {
    // Dữ liệu nhập sai: gộp lỗi của các ô thành một câu
    message = Object.values(error.errors).flat().join(', ')
  } else if (error.code >= 500) {
    message = 'Máy chủ đang gặp lỗi, vui lòng thử lại sau.'
  } else if (message === 'Unauthorized') {
    message = 'Bạn cần đăng nhập.'
  } else if (message === 'Forbidden resource') {
    message = 'Bạn không có quyền thực hiện việc này.'
  }

  return { status: false, code: error.code, message, errors: error.errors }
}
