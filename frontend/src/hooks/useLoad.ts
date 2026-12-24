// Tải dữ liệu khi mở một màn hình, kèm trạng thái đang tải và lỗi
import { useCallback, useEffect, useRef, useState } from 'react'
import { getError } from '../api/errors.ts'

// key đổi thì tải lại, ví dụ id của đơn hàng hoặc từ khóa tìm kiếm
export function useLoad<T>(load: () => Promise<T>, key = '') {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState('')

  // Số thứ tự của lần tải mới nhất. Kết quả của lần cũ về trễ thì bỏ qua
  const lastRequest = useRef(0)

  const reload = useCallback(async () => {
    lastRequest.current += 1
    const requestNumber = lastRequest.current
    try {
      const result = await load()
      if (requestNumber !== lastRequest.current) return
      setData(result)
      setError('')
    } catch (failure) {
      if (requestNumber === lastRequest.current) setError(getError(failure).message)
    }
    // load là hàm mới ở mỗi lần render nên không đưa vào đây, chỉ theo dõi key
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  useEffect(() => {
    void reload()
  }, [reload])

  return { data, error, reload }
}
