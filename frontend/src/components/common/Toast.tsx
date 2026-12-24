// Thông báo nhỏ ở góc màn hình, tự ẩn sau 4 giây
import { useEffect } from 'react'

export function Toast({ message, onClose }: { message: string; onClose: () => void }) {
  useEffect(() => {
    if (message === '') return
    const timer = setTimeout(onClose, 4000)
    return () => clearTimeout(timer)
  }, [message, onClose])

  if (message === '') return null
  return (
    <div className="toast" role="alert">
      {message}
    </div>
  )
}
