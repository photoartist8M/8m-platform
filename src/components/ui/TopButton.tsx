import type { ButtonHTMLAttributes } from 'react'

type TopButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'secondary' | 'primary' | 'icon'
}

export default function TopButton({
  variant = 'secondary',
  className = '',
  type = 'button',
  ...props
}: TopButtonProps) {
  return (
    <button
      {...props}
      type={type}
      className={`top-ui-button top-ui-button--${variant} ${className}`.trim()}
    />
  )
}
