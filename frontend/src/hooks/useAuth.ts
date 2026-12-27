// Người dùng đang đăng nhập (null là chưa đăng nhập)
import { useEffect, useState } from 'react'
import * as authApi from '../api/auth.ts'
import { clearSession, hasSession, refreshSession, saveSession } from '../api/session.ts'
import type { User } from '../types/user.ts'

export function useAuth() {
  const [user, setUser] = useState<User | null>(null)

  // false khi đang khôi phục phiên cũ, lúc đó chưa biết có đăng nhập hay không
  const [ready, setReady] = useState(!hasSession())

  // F5 làm mất access token, nên khi mở trang phải xin lại bằng refresh token
  useEffect(() => {
    if (!hasSession()) return

    async function restore() {
      try {
        if (await refreshSession()) setUser(await authApi.getMe())
      } catch {
        // Không khôi phục được thì coi như chưa đăng nhập
      } finally {
        setReady(true)
      }
    }
    void restore()
  }, [])

  async function signIn(email: string, password: string) {
    saveSession(await authApi.login(email, password))
    setUser(await authApi.getMe())
  }

  // Google dùng chung cho đăng nhập và đăng ký: chưa có tài khoản thì backend tự tạo
  async function signInWithGoogle(credential: string) {
    saveSession(await authApi.loginWithGoogle(credential))
    setUser(await authApi.getMe())
  }

  async function signUp(fullName: string, email: string, password: string) {
    await authApi.register(fullName, email, password)
    await signIn(email, password)
  }

  // Tải lại hồ sơ, ví dụ sau khi xác nhận email. Chưa đăng nhập thì không có gì để tải
  async function reloadUser() {
    if (hasSession()) setUser(await authApi.getMe())
  }

  async function signOut() {
    try {
      await authApi.logout()
    } catch {
      // Backend lỗi thì vẫn đăng xuất trên máy này
    }
    clearSession()
    setUser(null)
  }

  return { user, ready, setUser, signIn, signInWithGoogle, signUp, reloadUser, signOut }
}
