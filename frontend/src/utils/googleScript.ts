// Tải thư viện đăng nhập của Google. Hướng dẫn gốc:
// https://developers.google.com/identity/gsi/web/reference/js-reference

// Chỉ khai báo những phần web này dùng
type GoogleId = {
  initialize: (options: {
    client_id: string
    callback: (result: { credential: string }) => void
  }) => void
  renderButton: (
    parent: HTMLElement,
    options: { text: string; size: string; width: number; locale: string },
  ) => void
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } }
  }
}

const SCRIPT_URL = 'https://accounts.google.com/gsi/client'

// Nhớ lại lần tải đầu tiên, để chuyển trang qua lại không tải lần nữa
let loading: Promise<GoogleId> | null = null

export function loadGoogle(): Promise<GoogleId> {
  if (loading === null) loading = addScript()
  return loading
}

function addScript(): Promise<GoogleId> {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = SCRIPT_URL
    script.async = true

    script.onload = () => {
      if (window.google) resolve(window.google.accounts.id)
      else reject(new Error('Google script is empty'))
    }
    script.onerror = () => {
      loading = null // lần sau thử tải lại
      script.remove()
      reject(new Error('Cannot load Google script'))
    }

    document.head.append(script)
  })
}
