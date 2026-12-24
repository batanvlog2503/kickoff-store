// Khung chung của các trang đăng nhập, quên mật khẩu: ảnh bên trái, form bên phải
import type { ReactNode } from 'react'
import { photos } from '../../mocks/photos.ts'

export function AuthLayout({
  title,
  text,
  children,
}: {
  title: string
  text: string
  children: ReactNode
}) {
  return (
    <main className="auth-page">
      <div className="auth-art">
        <img src={photos.heroAlt} alt="Football player on the pitch" />
        <div>
          <span>MEMBERS ONLY</span>
          <h1>
            JOIN THE
            <br />
            FIRST TEAM.
          </h1>
          <p>Early access. Member drops. Your football world, all in one place.</p>
        </div>
      </div>
      <div className="auth-form">
        <span className="kicker red">KICKOFF MEMBERS</span>
        <h2>{title}</h2>
        <p>{text}</p>
        {children}
      </div>
    </main>
  )
}
