// Màn hình trống (giỏ hàng, yêu thích)
import { Icon } from './Icon.tsx'

export function EmptyState({
  title,
  text,
  action,
  go,
}: {
  title: string;
  text: string;
  action: string;
  go: () => void;
}) {
  return (
    <div className="empty-state">
      <span className="empty-k">K</span>
      <h1>{title}</h1>
      <p>{text}</p>
      <button className="btn dark" onClick={go}>
        {action} <Icon name="arrow" />
      </button>
    </div>
  );
}
