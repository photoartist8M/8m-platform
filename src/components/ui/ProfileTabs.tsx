import type { KeyboardEvent } from 'react'

export type ProfileTabId = 'exhibitions' | 'works' | 'about'

type ProfileTabsProps = {
  activeTab: ProfileTabId
  labels: Record<ProfileTabId, string>
  onChange: (tab: ProfileTabId) => void
  ariaLabel: string
}

const tabOrder: ProfileTabId[] = ['exhibitions', 'works', 'about']

export default function ProfileTabs({
  activeTab,
  labels,
  onChange,
  ariaLabel,
}: ProfileTabsProps) {
  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    const currentIndex = tabOrder.indexOf(activeTab)
    const direction = event.key === 'ArrowRight' ? 1 : -1
    const nextTab = tabOrder[(currentIndex + direction + tabOrder.length) % tabOrder.length]
    onChange(nextTab)
    document.getElementById(`profile-tab-${nextTab}`)?.focus()
  }

  return (
    <nav className="profile-tabs" role="tablist" aria-label={ariaLabel}>
      {tabOrder.map((tab) => (
        <button
          key={tab}
          id={`profile-tab-${tab}`}
          className="profile-tab"
          type="button"
          role="tab"
          aria-selected={activeTab === tab}
          aria-controls={`profile-panel-${tab}`}
          tabIndex={activeTab === tab ? 0 : -1}
          onClick={() => onChange(tab)}
          onKeyDown={handleKeyDown}
        >
          {labels[tab]}
        </button>
      ))}
    </nav>
  )
}
