import type { ReactNode } from 'react'
import { ChevronLeftIcon } from '../icons'

interface PageHeaderProps {
  title: string
  onBack: () => void
  action?: ReactNode
}

export function PageHeader({ title, onBack, action }: PageHeaderProps) {
  return (
    <header className="page__header">
      <button type="button" className="icon-button" aria-label="Go back" onClick={onBack}>
        <ChevronLeftIcon size={19} />
      </button>
      <h1 className="page__title">{title}</h1>
      <span style={{ marginLeft: 'auto' }}>{action}</span>
    </header>
  )
}
