import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useMyRegistrations, useCancelRegistration } from '../../hooks/useRegistrations'
import type { Registration } from '../../types'
import Card from '../../components/ui/Card'
import Badge from '../../components/ui/Badge'
import Tabs from '../../components/ui/Tabs'
import Pagination from '../../components/ui/Pagination'
import Modal from '../../components/ui/Modal'
import Button from '../../components/ui/Button'
import EmptyState from '../../components/ui/EmptyState'
import { formatEventDate, formatRelative } from '../../utils/formatDate'
import { PAGINATION } from '../../utils/constants'

const STATUS_TABS = [
  { id: '', label: 'All' },
  { id: 'CONFIRMED', label: 'Confirmed' },
  { id: 'CANCELLED', label: 'Cancelled' },
]

function RegistrationCardSkeleton() {
  return (
    <Card padding="md" className="animate-pulse">
      <div className="space-y-3">
        <div className="h-5 bg-gray-200 rounded w-2/3" />
        <div className="h-4 bg-gray-200 rounded w-1/2" />
        <div className="h-4 bg-gray-200 rounded w-1/3" />
        <div className="flex gap-3 mt-2">
          <div className="h-9 bg-gray-200 rounded w-24" />
          <div className="h-9 bg-gray-200 rounded w-36" />
        </div>
      </div>
    </Card>
  )
}

interface RegistrationCardProps {
  registration: Registration
  onCancel: (id: string) => void
  isCancelling: boolean
}

function RegistrationCard({ registration, onCancel, isCancelling }: RegistrationCardProps) {
  const event = registration.event
  const isConfirmed = registration.status === 'CONFIRMED'

  return (
    <Card padding="md">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-start gap-2">
            {event && (
              <Link
                to={`/events/${event.id}`}
                className="font-semibold text-gray-900 hover:text-primary-600 transition-colors truncate"
              >
                {event.title}
              </Link>
            )}
            <Badge variant={isConfirmed ? 'success' : 'danger'} size="sm" className="shrink-0">
              {registration.status}
            </Badge>
          </div>

          {event && (
            <p className="text-sm text-gray-500 mt-1">
              {formatEventDate(event.date)} &middot; {event.location}
            </p>
          )}

          <p className="text-sm text-gray-400 mt-1">
            Registered {formatRelative(registration.createdAt)}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {event && (
            <Link to={`/events/${event.id}`}>
              <Button variant="outline" size="sm">
                View Event
              </Button>
            </Link>
          )}
          {isConfirmed && (
            <Button
              variant="ghost"
              size="sm"
              className="text-red-600 hover:text-red-700 hover:bg-red-50"
              onClick={() => onCancel(registration.id)}
              loading={isCancelling}
            >
              Cancel
            </Button>
          )}
        </div>
      </div>
    </Card>
  )
}

export default function DashboardPage() {
  const navigate = useNavigate()
  const [statusTab, setStatusTab] = useState('')
  const [page, setPage] = useState<number>(PAGINATION.DEFAULT_PAGE)
  const [cancellingId, setCancellingId] = useState<string | null>(null)

  const params = {
    page,
    limit: PAGINATION.DEFAULT_LIMIT,
    status: statusTab || undefined,
  }

  const { data, isLoading, isError, error, refetch } = useMyRegistrations(params)
  const cancelMutation = useCancelRegistration()

  const handleCancel = () => {
    if (!cancellingId) return
    cancelMutation.mutate(cancellingId, {
      onSuccess: () => setCancellingId(null),
    })
  }

  const handleTabChange = (tabId: string) => {
    setStatusTab(tabId)
    setPage(PAGINATION.DEFAULT_PAGE)
  }

  const cancellingRegistration = data?.data?.find((r) => r.id === cancellingId)

  return (
    <div className="max-w-3xl mx-auto py-8 px-4">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">My Events</h1>
        <p className="text-sm text-gray-500 mt-1">Manage your event registrations</p>
      </div>

      <Tabs tabs={STATUS_TABS} activeTab={statusTab} onChange={handleTabChange} />

      <div className="mt-6 space-y-4">
        {isLoading && (
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <RegistrationCardSkeleton key={i} />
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
            <h3 className="text-lg font-medium text-gray-900">Failed to load registrations</h3>
            <p className="text-sm text-gray-500 mt-1">{(error as any)?.message || 'Something went wrong.'}</p>
            <Button variant="outline" size="sm" className="mt-4" onClick={() => refetch()}>
              Try Again
            </Button>
          </div>
        )}

        {!isLoading && !isError && data && data.data.length === 0 && (
          <EmptyState
            title="No registrations yet"
            description="Browse events and register to get started"
            action={{ label: 'Browse Events', onClick: () => navigate('/') }}
          />
        )}

        {!isLoading && !isError && data && data.data.length > 0 && (
          <>
            {data.data.map((registration: Registration) => (
              <RegistrationCard
                key={registration.id}
                registration={registration}
                onCancel={setCancellingId}
                isCancelling={cancelMutation.isPending && cancellingId === registration.id}
              />
            ))}
            <Pagination
              page={data.meta.page}
              totalPages={data.meta.totalPages}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      <Modal
        open={!!cancellingId}
        onClose={() => setCancellingId(null)}
        title="Cancel Registration"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setCancellingId(null)}>
              Keep Registration
            </Button>
            <Button
              variant="danger"
              loading={cancelMutation.isPending}
              onClick={handleCancel}
            >
              Yes, Cancel
            </Button>
          </>
        }
      >
        <p className="text-sm text-gray-600">
          Are you sure you want to cancel your registration for{' '}
          <strong>{cancellingRegistration?.event?.title || 'this event'}</strong>?
        </p>
      </Modal>
    </div>
  )
}
