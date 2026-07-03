import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQueryClient, useMutation } from '@tanstack/react-query'
import { useEvents } from '../../hooks/useEvents'
import { deleteEvent } from '../../api/events'
import type { Event } from '../../types'
import Button from '../../components/ui/Button'
import Table from '../../components/ui/Table'
import Badge from '../../components/ui/Badge'
import Pagination from '../../components/ui/Pagination'
import Modal from '../../components/ui/Modal'
import EmptyState from '../../components/ui/EmptyState'
import Spinner from '../../components/ui/Spinner'
import { formatEventDate } from '../../utils/formatDate'
import { PAGINATION } from '../../utils/constants'

export default function MyEventsPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState<number>(PAGINATION.DEFAULT_PAGE)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const { data, isLoading, isError, error, refetch } = useEvents({
    organizerId: 'me',
    page,
    limit: PAGINATION.DEFAULT_LIMIT,
    search: search || undefined,
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteEvent(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] })
      setDeleteId(null)
    },
  })

  const deletingEvent = data?.data?.find((e) => e.id === deleteId)

  const columns = [
    {
      key: 'title',
      header: 'Title',
      render: (event: Event) => (
        <span className="font-medium text-gray-900">{event.title}</span>
      ),
    },
    {
      key: 'date',
      header: 'Date',
      render: (event: Event) => (
        <span className="text-gray-500">{formatEventDate(event.date)}</span>
      ),
    },
    {
      key: 'registrationsCount',
      header: 'Registrations',
      render: (event: Event) => (
        <span className="text-gray-500">
          {event.registrationsCount ?? 0} / {event.capacity}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (event: Event) => {
        const utilization = event.registrationsCount
          ? Math.round((event.registrationsCount / event.capacity) * 100)
          : 0
        return (
          <Badge variant={utilization >= 90 ? 'warning' : 'success'} size="sm">
            {utilization}% full
          </Badge>
        )
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (event: Event) => (
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => navigate(`/organizer/events/${event.id}/edit`)}>
            Edit
          </Button>
          <Button variant="ghost" size="sm" onClick={() => navigate(`/organizer/events/${event.id}/analytics`)}>
            Analytics
          </Button>
          <Button variant="ghost" size="sm" onClick={() => navigate(`/organizer/events/${event.id}/registrations`)}>
            Registrations
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="text-red-600 hover:text-red-700 hover:bg-red-50"
            onClick={() => setDeleteId(event.id)}
          >
            Delete
          </Button>
        </div>
      ),
    },
  ]

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Events</h1>
          <p className="text-sm text-gray-500 mt-1">Manage your events</p>
        </div>
        <Button onClick={() => navigate('/organizer/events/new')}>
          Create Event
        </Button>
      </div>

      <div className="mb-4">
        <input
          type="search"
          placeholder="Search events..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value)
            setPage(PAGINATION.DEFAULT_PAGE)
          }}
          className="w-full max-w-sm rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 transition-colors"
        />
      </div>

      {isLoading && (
        <div className="flex justify-center py-12"><Spinner size="lg" /></div>
      )}

      {isError && (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="rounded-full bg-red-100 p-3 mb-4">
            <svg className="w-6 h-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900">Failed to load events</h3>
          <p className="text-sm text-gray-500 mt-1">{(error as any)?.message || 'Something went wrong.'}</p>
          <Button variant="outline" size="sm" className="mt-4" onClick={() => refetch()}>
            Try Again
          </Button>
        </div>
      )}

      {!isLoading && !isError && data && data.data.length === 0 && (
        <EmptyState
          title="No events yet"
          description="Create your first event to get started"
          action={{ label: 'Create Your First Event', onClick: () => navigate('/organizer/events/new') }}
        />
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

      <Modal
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        title="Delete Event"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleteId(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              loading={deleteMutation.isPending}
              onClick={() => deleteId && deleteMutation.mutate(deleteId)}
            >
              Delete
            </Button>
          </>
        }
      >
        <p className="text-sm text-gray-600">
          Are you sure you want to delete <strong>{deletingEvent?.title || 'this event'}</strong>?
          This action cannot be undone.
        </p>
      </Modal>
    </div>
  )
}
