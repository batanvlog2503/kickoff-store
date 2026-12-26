// Đếm số request đang chạy, để thanh LoadingBar biết lúc nào cần hiện.
// client.ts báo vào đây, LoadingBar.tsx nghe từ đây

type Listener = (loading: boolean) => void

let runningRequests = 0
let listener: Listener | null = null

// LoadingBar đăng ký nghe. Trả về hàm để ngừng nghe
export function watchLoading(newListener: Listener) {
  listener = newListener
  newListener(runningRequests > 0)
  return () => {
    listener = null
  }
}

// Bọc quanh một request: bắt đầu thì +1, xong (kể cả lỗi) thì -1
export async function trackLoading<T>(request: Promise<T>): Promise<T> {
  runningRequests += 1
  listener?.(true)
  try {
    return await request
  } finally {
    runningRequests -= 1
    listener?.(runningRequests > 0)
  }
}
