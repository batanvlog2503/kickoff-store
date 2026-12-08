import { Link } from 'react-router'

// Logo dùng chung cho Header và Footer
export function Logo() {
  return (
    <Link to="/" className="logo">
      <i>K</i>
      <span>
        KICKOFF
        <br />
        STORE
      </span>
    </Link>
  )
}
