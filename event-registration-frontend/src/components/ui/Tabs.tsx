import { cn } from '../../utils/cn'
import Badge from './Badge'

interface Tab {
  id: string
  label: string
  count?: number
}

interface TabsProps {
  tabs: Tab[]
  activeTab: string
  onChange: (tabId: string) => void
}

export default function Tabs({ tabs, activeTab, onChange }: TabsProps) {
  return (
    <div className="border-b border-gray-200">
      <nav className="flex gap-4" role="tablist">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => onChange(tab.id)}
            className={cn(
              'pb-2 text-sm font-medium border-b-2 transition-colors inline-flex items-center gap-2',
              activeTab === tab.id
                ? 'border-primary-600 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700',
            )}
          >
            {tab.label}
            {tab.count !== undefined && (
              <Badge variant="neutral" size="sm">{tab.count}</Badge>
            )}
          </button>
        ))}
      </nav>
    </div>
  )
}
