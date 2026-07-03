import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getEventRegistrations } from '../../api/events'
import { useEvent } from '../../hooks/useEvents'
import type { Registration } from '../../types'
import Button from '../../components/ui/Button'
import Table from '../../components/ui/Table'
import Badge from '../../components/ui/Badge'
import Pagination from '../../components/ui/Pagination'
import Tabs from '../../components/ui/Tabs'
import Spinner from '../../components/ui/Spinner'
import { formatEventDate } from '../../utils/formatDate'
import { PAGINATION } from '../../utils/constants'

const STATUS_TABS = [
  { id: '', label: 'All' },
  { id: 'CONFIRMED', label: 'Confirmed' },
  { id: 'CANCELLED', label: 'Cancelled' },
]

export default function EventRegistrationsPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [page, setPage] = useState<number>(PAGINATION.DEFAULT_PAGE)
  const [statusFilter, setStatusFilter] = useState('')

  const { data: event } = useEvent(id!)
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['events', id, 'registrations', { page, status: statusFilter || undefined }],
    queryFn: () => getEventRegistrations(id!, { page, limit: PAGINATION.DEFAULT_LIMIT, status: statusFilter || undefined }),
    enabled: !!id,
  })

  const columns = [
    {
      key: '#',
      header: '#',
      render: (_: Registration, index: number) => (
        <span className="text-gray-400">{(page - 1) * PAGINATION.DEFAULT_LIMIT + index + 1}</span>
      ),
    },
    {
      key: 'name',
      header: 'Name',
      render: (registration: Registration) => (
        <span className="font-medium text-gray-900">{registration.user?.name || 'N/A'}</span>
      ),
    },
    {
      key: 'email',
      header: 'Email',
      render: (registration: Registration) => (
        <span className="text-gray-500">{registration.user?.email || 'N/A'}</span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (registration: Registration) => (
        <Badge variant={registration.status === 'CONFIRMED' ? 'success' : 'danger'} size="sm">
          {registration.status}
        </Badge>
      ),
    },
    {
      key: 'createdAt',
      header: 'Registered At',
      render: (registration: Registration) => (
        <span className="text-gray-500">{formatEventDate(registration.createdAt)}</span>
      ),
    },
  ]

  return (
    <div>
      <div className="mb-6">
        <button
          onClick={() => navigate('/organizer/events')}
          className="text-sm text-primary-600 hover:text-primary-700 transition-colors mb-1 inline-block"
        >
          &larr; Back to Events
        </button>
        <h1 className="text-2xl font-bold text-gray-900">{event?.title || 'Registrations'}</h1>
        <p className="text-sm text-gray-500 mt-1">View and manage attendee registrations</p>
      </div>

      <Tabs tabs={STATUS_TABS} activeTab={statusFilter} onChange={(tabId) => { setStatusFilter(tabId); setPage(PAGINATION.DEFAULT_PAGE) }} />

      <div className="mt-6">
        {isLoading && (
          <div className="flex justify-center py-12"><Spinner size="lg" /></div>
        )}

        {isError && (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <h3 className="text-lg font-medium text-gray-900">Failed to load registrations</h3>
            <p className="text-sm text-gray-500 mt-1">{(error as any)?.message || 'Something went wrong.'}</p>
            <Button variant="outline" size="sm" className="mt-4" onClick={() => refetch()}>
              Try Again
            </Button>
          </div>
        )}

        {!isLoading && !isError && data && data.data.length === 0 && (
          <div className="py-16 text-center">
            <h3 className="text-lg font-medium text-gray-900">No registrations yet</h3>
            <p className="text-sm text-gray-500 mt-1">No attendees have registered for this event.</p>
          </div>
        )}

        {!isLoading && !isError && data && data.data.length > 0 && (
          <>
            <Table columns={columns} data={data.data} />
            <div className="mt-6">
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
