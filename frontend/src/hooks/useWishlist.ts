// Danh sách yêu thích. Khi nối API chỉ cần sửa file này
import { useState } from 'react'

export function useWishlist() {
  // [2] là dữ liệu giả có sẵn trong bản demo
  const [ids, setIds] = useState<number[]>([2])

  // Đang thích thì bỏ, chưa thích thì thêm
  function toggle(productId: number) {
    setIds((current) => {
      if (current.includes(productId)) return current.filter((id) => id !== productId)
      return [...current, productId]
    })
  }

  return { ids, toggle }
}
