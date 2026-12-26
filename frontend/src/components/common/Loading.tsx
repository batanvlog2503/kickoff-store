// Báo đang tải: vòng xoay kèm chữ.
// Mặc định nằm giữa trang, thêm small thì chỉ là một dòng nhỏ
import { Spinner } from './Spinner.tsx'

export function Loading({ text, small = false }: { text: string; small?: boolean }) {
  return (
    <div className={small ? 'loading-line' : 'page-message'} role="status">
      <Spinner size={small ? 18 : 42} />
      <p>{text}</p>
    </div>
  )
}
