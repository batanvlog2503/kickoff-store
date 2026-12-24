// Danh sách yêu thích lưu ở backend
import { useEffect, useState } from 'react'
import { addWish, getWishlistIds, removeWish } from '../api/account.ts'

export function useWishlist(userId: string) {
  const [ids, setIds] = useState<string[]>([])

  useEffect(() => {
    let cancelled = false
    async function load() {
      const result = userId ? await getWishlistIds() : []
      if (!cancelled) setIds(result)
    }
    load().catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [userId])

  // Đang thích thì bỏ, chưa thích thì thêm
  async function toggle(productId: string) {
    if (ids.includes(productId)) {
      await removeWish(productId)
      setIds((current) => current.filter((id) => id !== productId))
    } else {
      await addWish(productId)
      setIds((current) => [...current, productId])
    }
  }

  return { ids, toggle }
}
