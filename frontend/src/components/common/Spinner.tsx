// Vòng tròn xoay, đặt trong nút hoặc cạnh chữ. Màu theo màu chữ xung quanh
export function Spinner({ size = 18 }: { size?: number }) {
  return <span className="spinner" style={{ width: size, height: size }} aria-hidden="true" />
}
