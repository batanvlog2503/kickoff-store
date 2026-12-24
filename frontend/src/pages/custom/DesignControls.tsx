// Các ô chọn họa tiết, màu và chữ in
import type { DesignInput, DesignPattern } from '../../types/design.ts'
import { CustomPrintFields } from '../product/CustomPrintFields.tsx'

const patterns: { value: DesignPattern; label: string }[] = [
  { value: 'PLAIN', label: 'PLAIN' },
  { value: 'STRIPES', label: 'STRIPES' },
  { value: 'PINSTRIPE', label: 'PINSTRIPE' },
  { value: 'BAND', label: 'BAND' },
  { value: 'SASH', label: 'SASH' },
  { value: 'CENTER', label: 'CENTRE' },
  { value: 'FADE', label: 'FADE' },
  { value: 'WAVES', label: 'WAVES' },
]

const colors = [
  { key: 'bodyColor', label: 'BODY' },
  { key: 'accentColor', label: 'PATTERN & TRIM' },
  { key: 'sleeveColor', label: 'SLEEVES' },
] as const // as const: key chỉ được là 3 chữ trên, gõ sai là TypeScript báo lỗi

export function DesignControls({
  design,
  onChange,
}: {
  design: DesignInput
  // Partial: chỉ cần gửi phần thay đổi, ví dụ { pattern: 'SASH' }
  onChange: (change: Partial<DesignInput>) => void
}) {
  return (
    <>
      <div className="choice">
        <b className="choice-title">PATTERN</b>
        <div className="pattern-list">
          {patterns.map((pattern) => (
            <button
              key={pattern.value}
              className={design.pattern === pattern.value ? 'active' : ''}
              onClick={() => onChange({ pattern: pattern.value })}
            >
              {pattern.label}
            </button>
          ))}
        </div>
      </div>

      <div className="color-list">
        {colors.map((color) => (
          <label key={color.key}>
            <input
              type="color"
              value={design[color.key]}
              onChange={(event) => onChange({ [color.key]: event.target.value })}
            />
            {color.label}
          </label>
        ))}
      </div>

      <CustomPrintFields
        name={design.customName}
        number={design.customNumber}
        onNameChange={(customName) => onChange({ customName })}
        onNumberChange={(customNumber) => onChange({ customNumber })}
      />
    </>
  )
}
