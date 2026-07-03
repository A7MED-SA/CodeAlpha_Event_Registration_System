import { useSearchParams } from 'react-router-dom'
import { useEvents } from '../../hooks/useEvents'
import type { EventListParams, Event } from '../../types'
import EventCard from '../../components/events/EventCard'
import EventFilters from '../../components/events/EventFilters'
import Pagination from '../../components/ui/Pagination'
import EmptyState from '../../components/ui/EmptyState'
import Card from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import { PAGINATION } from '../../utils/constants'

function EventCardSkeleton() {
  return (
    <Card padding="md" className="flex flex-col gap-3 animate-pulse">
      <div className="flex justify-between">
        <div className="h-5 bg-gray-200 rounded w-3/4" />
        <div className="h-5 bg-gray-200 rounded w-16" />
      </div>
      <div className="space-y-2">
        <div className="h-4 bg-gray-200 rounded w-1/2" />
        <div className="h-4 bg-gray-200 rounded w-2/3" />
      </div>
      <div className="space-y-1">
        <div className="h-2 bg-gray-200 rounded-full w-full" />
        <div className="h-4 bg-gray-200 rounded w-1/3" />
      </div>
      <div className="h-4 bg-gray-200 rounded w-24" />
    </Card>
  )
}

export default function LandingPage() {
  const [searchParams, setSearchParams] = useSearchParams()

  const filters: EventListParams = {
    page: Number(searchParams.get('page')) || PAGINATION.DEFAULT_PAGE,
    limit: PAGINATION.DEFAULT_LIMIT,
    search: searchParams.get('search') || undefined,
    dateFrom: searchParams.get('dateFrom') || undefined,
    dateTo: searchParams.get('dateTo') || undefined,
    sortBy: (searchParams.get('sortBy') as any) || 'date',
    sortOrder: (searchParams.get('sortOrder') as any) || 'asc',
  }

  const { data, isLoading, isError, error, refetch } = useEvents(filters)

  const updateFilters = (next: EventListParams) => {
    const cleaned: Record<string, string> = {}
    if (next.search) cleaned.search = next.search
    if (next.dateFrom) cleaned.dateFrom = next.dateFrom
    if (next.dateTo) cleaned.dateTo = next.dateTo
    if (next.sortBy && next.sortBy !== 'date') cleaned.sortBy = next.sortBy
    if (next.sortOrder && next.sortOrder !== 'asc') cleaned.sortOrder = next.sortOrder
    if (next.page && next.page > 1) cleaned.page = String(next.page)
    setSearchParams(cleaned)
  }

  const clearFilters = () => setSearchParams({})

  return (
    <div>
      <section className="bg-gradient-to-br from-primary-50 to-white py-20 -mt-4 -mx-4 px-4 mb-8">
        <div className="max-w-3xl mx-auto text-center">
          <h1 className="text-4xl sm:text-5xl font-extrabold text-gray-900 tracking-tight">
            Discover &amp; Register for Events
          </h1>
          <p className="text-lg text-gray-600 mt-4 max-w-xl mx-auto">
            Find and book amazing events in your area. From conferences to workshops, we have it all.
          </p>
          <Button
            className="mt-8"
            size="lg"
            onClick={() => document.getElementById('events-section')?.scrollIntoView({ behavior: 'smooth' })}
          >
            Browse Events
          </Button>
        </div>
      </section>

      <section id="events-section" className="max-w-6xl mx-auto px-4 pb-16">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <h2 className="text-2xl font-bold text-gray-900">Upcoming Events</h2>
          {data && (
            <p className="text-sm text-gray-500">
              {data.meta.total} event{data.meta.total !== 1 ? 's' : ''} found
            </p>
          )}
        </div>

        <EventFilters filters={filters} onChange={updateFilters} />

        <div className="mt-6">
          {isLoading && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <EventCardSkeleton key={i} />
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
              <h3 className="text-lg font-medium text-gray-900">Failed to load events</h3>
              <p className="text-sm text-gray-500 mt-1">{(error as any)?.message || 'Something went wrong. Please try again.'}</p>
              <Button variant="outline" size="sm" className="mt-4" onClick={() => refetch()}>
                Try Again
              </Button>
            </div>
          )}

          {!isLoading && !isError && data && data.data.length === 0 && (
            <EmptyState
              title="No events found"
              description="Try adjusting your search or filters to find what you're looking for."
              action={filters.search || filters.dateFrom || filters.dateTo ? {
                label: 'Clear Filters',
                onClick: clearFilters,
              } : undefined}
            />
          )}

          {!isLoading && !isError && data && data.data.length > 0 && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {data.data.map((event: Event) => (
                  <EventCard key={event.id} event={event} />
                ))}
              </div>

              <div className="mt-8">
                <Pagination
                  page={data.meta.page}
                  totalPages={data.meta.totalPages}
                  onPageChange={(page) => updateFilters({ ...filters, page })}
                />
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  )
}
