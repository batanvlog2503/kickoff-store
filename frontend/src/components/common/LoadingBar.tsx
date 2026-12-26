// Vạch đỏ chạy ngang trên cùng khi web đang chờ backend (utils/loadingStatus.ts)
import { useEffect, useState } from 'react'
import { watchLoading } from '../../utils/loadingStatus.ts'

const WAIT_BEFORE_SHOW = 150 // xong nhanh hơn 0,15 giây thì khỏi hiện, tránh nhấp nháy

export function LoadingBar() {
  const [loading, setLoading] = useState(false)
  const [visible, setVisible] = useState(false)

  // Bước 1: nghe xem có request nào đang chạy không
  useEffect(() => watchLoading(setLoading), [])

  // Bước 2: chờ một chút rồi mới hiện
  useEffect(() => {
    if (!loading) return
    const timer = setTimeout(() => setVisible(true), WAIT_BEFORE_SHOW)
    return () => {
      clearTimeout(timer)
      setVisible(false)
    }
  }, [loading])

  if (!visible) return null
  return <div className="loading-bar" aria-hidden="true" />
}
