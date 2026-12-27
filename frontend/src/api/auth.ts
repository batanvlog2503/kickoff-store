import type { User } from '../types/user.ts'
import { apiGet, apiPatch, apiPost } from './client.ts'
import type { LoginResult } from './session.ts'

export const login = (email: string, password: string) =>
  apiPost<LoginResult>('/auth/login', { email, password })

// credential là mã Google cấp sau khi khách chọn tài khoản
export const loginWithGoogle = (credential: string) =>
  apiPost<LoginResult>('/auth/google', { credential })

export const register = (fullName: string, email: string, password: string) =>
  apiPost<User>('/users', { fullName, email, password })

export const logout = () => apiPost<void>('/auth/logout')

export const getMe = () => apiGet<User>('/users/me')

export const updateMe = (changes: { fullName: string; phone?: string }) =>
  apiPatch<User>('/users/me', changes)

export const forgotPassword = (email: string) => apiPost<void>('/auth/forgot-password', { email })

export const resetPassword = (token: string, newPassword: string) =>
  apiPost<void>('/auth/reset-password', { token, newPassword })

// token nằm trong link của thư xác nhận
export const verifyEmail = (token: string) => apiPost<void>('/users/verify-email', { token })

export const resendVerification = () => apiPost<void>('/users/me/resend-verification')
