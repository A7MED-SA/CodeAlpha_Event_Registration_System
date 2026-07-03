import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useNotifications } from '../../hooks/useNotifications'
import type { Notification } from '../../types'
import Card from '../../components/ui/Card'
import Tabs from '../../components/ui/Tabs'
import Pagination from '../../components/ui/Pagination'
import EmptyState from '../../components/ui/EmptyState'
import Button from '../../components/ui/Button'
import { formatRelative } from '../../utils/formatDate'
import { cn } from '../../utils/cn'
import { PAGINATION } from '../../utils/constants'

const STATUS_TABS = [
  { id: '', label: 'All' },
  { id: 'SENT', label: 'Sent' },
  { id: 'FAILED', label: 'Failed' },
]

function NotificationCardSkeleton() {
  return (
    <Card padding="md" className="animate-pulse">
      <div className="space-y-3">
        <div className="h-5 bg-gray-200 rounded w-1/2" />
        <div className="h-4 bg-gray-200 rounded w-1/3" />
      </div>
    </Card>
  )
}

function StatusIcon({ status }: { status: string }) {
  if (status === 'SENT') {
    return (
      <svg className="w-5 h-5 text-green-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    )
  }
  if (status === 'FAILED') {
    return (
      <svg className="w-5 h-5 text-red-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
      </svg>
    )
  }
  return (
    <svg className="w-5 h-5 text-yellow-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  )
}

function NotificationCard({ notification }: { notification: Notification }) {
  const [expanded, setExpanded] = useState(false)

  return (
    <Card padding="md" hoverable onClick={() => setExpanded(!expanded)}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <StatusIcon status={notification.status} />
          <div className="min-w-0">
            <p className="font-medium text-gray-900 truncate">{notification.subject}</p>
            <p className="text-sm text-gray-500 mt-0.5">
              {formatRelative(notification.createdAt)}
              {notification.event && <>&nbsp;&middot;&nbsp;{notification.event.title}</>}
            </p>
          </div>
        </div>
        <svg
          className={cn(
            'w-5 h-5 text-gray-400 shrink-0 mt-1 transition-transform duration-200',
            expanded && 'rotate-180',
          )}
          fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
        </svg>
      </div>

      {expanded && (
        <div className="mt-4 pt-4 border-t border-gray-100 space-y-3">
          {notification.body && (
            <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">
              {notification.body}
            </p>
          )}
          {notification.event && (
            <Link
              to={`/events/${(notification as any).eventId}`}
              className="inline-flex items-center gap-1 text-sm text-primary-600 hover:text-primary-700 font-medium"
            >
              View Event
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
              </svg>
            </Link>
          )}
        </div>
      )}
    </Card>
  )
}

export default function NotificationsPage() {
  const [statusTab, setStatusTab] = useState('')
  const [page, setPage] = useState<number>(PAGINATION.DEFAULT_PAGE)

  const params = {
    page,
    limit: PAGINATION.DEFAULT_LIMIT,
    status: statusTab || undefined,
  }

  const { data, isLoading, isError, error, refetch } = useNotifications(params)

  const handleTabChange = (tabId: string) => {
    setStatusTab(tabId)
    setPage(PAGINATION.DEFAULT_PAGE)
  }

  return (
    <div className="max-w-3xl mx-auto py-8 px-4">
      <h1 className="text-2xl font-bold text-gray-900 mb-1">Notifications</h1>
      <p className="text-sm text-gray-500 mb-6">Email notifications sent to you</p>

      <Tabs tabs={STATUS_TABS} activeTab={statusTab} onChange={handleTabChange} />

      <div className="mt-6 space-y-3">
        {isLoading && (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <NotificationCardSkeleton key={i} />
            ))}
          </div>
        )}

        {isError && (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="rounded-full bg-red-100 p-3 mb-4">
              <svg className="w-6 h-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-gray-900">Failed to load notifications</h3>
            <p className="text-sm text-gray-500 mt-1">{(error as any)?.message || 'Something went wrong.'}</p>
            <Button variant="outline" size="sm" className="mt-4" onClick={() => refetch()}>
              Try Again
            </Button>
          </div>
        )}

        {!isLoading && !isError && data && data.data.length === 0 && (
          <EmptyState title="No notifications" />
        )}

        {!isLoading && !isError && data && data.data.length > 0 && (
          <>
            {data.data.map((notification: Notification) => (
              <NotificationCard key={notification.id} notification={notification} />
            ))}
            <div className="pt-4">
              <Pagination
                page={data.meta.page}
                totalPages={data.meta.totalPages}
                onPageChange={setPage}
              />
            </div>
          </>
        )}
      </div>
    </div>
  )
}
