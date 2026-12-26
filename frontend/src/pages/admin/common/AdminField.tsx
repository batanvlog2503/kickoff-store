// Một ô trong form quản trị: nhãn ở trên, ô nhập (children) ở dưới
import type { ReactNode } from 'react'

export function AdminField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="admin-field">
      <span>{label}</span>
      {children}
    </label>
  )
}
