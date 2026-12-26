// Dòng thông báo hoặc báo lỗi ở giữa trang. Đang tải thì dùng Loading.tsx
export function PageMessage({ text, onRetry }: { text: string; onRetry?: () => void }) {
  return (
    <div className="page-message" role="status">
      <p>{text}</p>
      {onRetry && (
        <button className="btn dark" onClick={onRetry}>
          TRY AGAIN
        </button>
      )}
    </div>
  )
}
