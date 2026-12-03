import type { HTMLAttributes } from 'react'

type GlassPanelProps = HTMLAttributes<HTMLDivElement>

export default function GlassPanel({ className = '', ...props }: GlassPanelProps) {
  return (
    <div
      {...props}
      className={`top-glass ${className}`.trim()}
    />
  )
}
