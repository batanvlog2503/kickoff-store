// Dòng báo "đang tải" hoặc "có lỗi" ở giữa trang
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
