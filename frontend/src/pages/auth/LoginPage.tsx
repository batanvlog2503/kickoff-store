// Đăng nhập, đăng ký
import { useState } from 'react'
import type { Page } from '../../types/navigation.ts'
import { Icon } from '../../components/common/Icon.tsx'
import { photos } from '../../mocks/photos.ts'

export function LoginPage({ go }: { go: (p: Page) => void }) {
  const [register, setRegister] = useState(false);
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
        <h2>{register ? "CREATE ACCOUNT" : "WELCOME BACK"}</h2>
        <p>
          {register
            ? "One account. Every advantage."
            : "Sign in to access your orders and member benefits."}
        </p>
        {register && (
          <div className="two">
            <input placeholder="First name" />
            <input placeholder="Last name" />
          </div>
        )}
        <input type="email" placeholder="Email address" />
        <input type="password" placeholder="Password" />
        <button className="btn dark" onClick={() => go("profile")}>
          {register ? "CREATE ACCOUNT" : "SIGN IN"} <Icon name="arrow" />
        </button>
        <div className="or">
          <i />
          OR
          <i />
        </div>
        <button className="social">CONTINUE WITH GOOGLE</button>
        <p className="switch">
          {register ? "Already a member?" : "Not a member yet?"}{" "}
          <button onClick={() => setRegister(!register)}>{register ? "SIGN IN" : "JOIN US"}</button>
        </p>
      </div>
    </main>
  );
}
