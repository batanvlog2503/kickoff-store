import { isEmail, isEmpty } from '../../utils/validate.ts'

export type AuthForm = { fullName: string; email: string; password: string }

// Mỗi ô có thể có một câu báo lỗi, ô nào đúng thì không có
export type AuthErrors = Partial<Record<keyof AuthForm, string>>

export function validateAuth(form: AuthForm, isRegister: boolean) {
  const errors: AuthErrors = {}

  if (isRegister && isEmpty(form.fullName)) errors.fullName = 'Enter your name'
  if (!isEmail(form.email)) errors.email = 'Enter a valid email address'

  // Backend cũng yêu cầu tối thiểu 8 ký tự khi đăng ký
  if (isRegister && form.password.length < 8) errors.password = 'Use at least 8 characters'
  if (!isRegister && form.password === '') errors.password = 'Enter your password'

  return errors
}
