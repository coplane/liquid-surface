import { Minus, Plus } from 'lucide-react'
import type { ReactNode } from 'react'

export function Stack({ children }: { children: ReactNode }) {
  return <div className="stack">{children}</div>
}
export function Stepper({
  label,
  value,
  onChange,
}: {
  label: string
  value: number
  onChange: (value: number) => void
}) {
  return (
    <div className="step">
      <span>{label}</span>
      <div className="stepper">
        <button
          type="button"
          disabled={value <= 1}
          aria-label={'Decrease ' + label.toLowerCase()}
          onClick={() => onChange(value - 1)}
        >
          <Minus />
        </button>
        <output aria-label={label}>{value}</output>
        <button
          type="button"
          disabled={value >= 12}
          aria-label={'Increase ' + label.toLowerCase()}
          onClick={() => onChange(value + 1)}
        >
          <Plus />
        </button>
      </div>
    </div>
  )
}
export function Meter({ value, max }: { value: number; max: number }) {
  const count = Math.min(32, Math.ceil(max))
  return (
    <div className="meter" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <i key={i} className={i / count < value / max ? 'filled' : ''} />
      ))}
    </div>
  )
}
export function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="metric">
      <span>{label}</span>
      <output aria-label={label}>{value}</output>
    </div>
  )
}
