import type { ButtonHTMLAttributes } from 'react'

type ProfileButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'outline' | 'quiet' | 'icon' | 'danger'
}

export default function ProfileButton({
  variant = 'quiet',
  className = '',
  type = 'button',
  ...props
}: ProfileButtonProps) {
  const classes = ['profile-button', `profile-button--${variant}`, className]
    .filter(Boolean)
    .join(' ')

  return <button type={type} className={classes} {...props} />
}
