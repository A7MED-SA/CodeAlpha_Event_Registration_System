import { useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { useEvent } from '../../hooks/useEvents'
import { useMyRegistrations, useRegisterForEvent, useCancelRegistration } from '../../hooks/useRegistrations'
import { formatEventDate } from '../../utils/formatDate'
import Card from '../../components/ui/Card'
import Badge from '../../components/ui/Badge'
import Button from '../../components/ui/Button'
import Modal from '../../components/ui/Modal'
import { cn } from '../../utils/cn'

function DetailSkeleton() {
  return (
    <div className="max-w-3xl mx-auto animate-pulse space-y-6 py-8">
      <div className="h-4 bg-gray-200 rounded w-24" />
      <div className="h-8 bg-gray-200 rounded w-3/4" />
      <div className="space-y-3">
        <div className="h-4 bg-gray-200 rounded w-1/2" />
        <div className="h-4 bg-gray-200 rounded w-2/3" />
        <div className="h-4 bg-gray-200 rounded w-1/3" />
      </div>
      <div className="h-24 bg-gray-200 rounded" />
      <div className="h-40 bg-gray-200 rounded" />
    </div>
  )
}

export default function EventDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()

  const { data: event, isLoading, isError, error, refetch } = useEvent(id!)
  const { data: registrationsData, isLoading: regsLoading } = useMyRegistrations()
  const registerMutation = useRegisterForEvent(id!)
  const cancelMutation = useCancelRegistration()
  const [showCancelConfirm, setShowCancelConfirm] = useState(false)

  if (isLoading) return <DetailSkeleton />

  if (isError) {
    return (
      <div className="max-w-3xl mx-auto py-16 text-center">
        <div className="rounded-full bg-red-100 p-3 w-fit mx-auto mb-4">
          <svg className="w-6 h-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
          </svg>
        </div>
        <h2 className="text-lg font-semibold text-gray-900">Failed to load event</h2>
        <p className="text-sm text-gray-500 mt-1">{(error as any)?.message || 'Something went wrong.'}</p>
        <Button variant="outline" size="sm" className="mt-4" onClick={() => refetch()}>
          Try Again
        </Button>
      </div>
    )
  }

  if (!event) {
    navigate('/not-found', { replace: true })
    return null
  }

  const utilization = event.registrationsCount
    ? Math.round((event.registrationsCount / event.capacity) * 100)
    : 0

  const isFull = utilization >= 100

  const myRegistration = registrationsData?.data?.find(
    (r) => (r.eventId ?? r.event?.id) === event.id && r.status === 'CONFIRMED'
  )

  const progressColor =
    utilization >= 95 ? 'bg-red-500' : utilization >= 80 ? 'bg-yellow-500' : 'bg-green-500'

  const spotsRemaining = event.capacity - (event.registrationsCount ?? 0)

  const handleCancel = () => {
    if (!myRegistration) return
    cancelMutation.mutate(myRegistration.id, {
      onSuccess: () => setShowCancelConfirm(false),
    })
  }

  return (
    <div className="max-w-3xl mx-auto py-8 px-4">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-6 transition-colors"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
        </svg>
        All Events
      </Link>

      <div className="flex flex-col lg:flex-row gap-8">
        <div className="flex-1 space-y-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{event.title}</h1>
            {event.organizer && (
              <p className="text-sm text-gray-500 mt-2">
                Organized by <span className="font-medium text-gray-700">{event.organizer.name}</span>
              </p>
            )}
          </div>

          <Card padding="md" className="space-y-3">
            <div className="flex items-center gap-2.5 text-gray-600">
              <svg className="w-5 h-5 shrink-0 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
              </svg>
              <span className="text-sm">{formatEventDate(event.date)}</span>
            </div>

            <div className="flex items-center gap-2.5 text-gray-600">
              <svg className="w-5 h-5 shrink-0 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
              </svg>
              <span className="text-sm">{event.location}</span>
            </div>

            {event.organizer && (
              <div className="flex items-center gap-2.5 text-gray-600">
                <svg className="w-5 h-5 shrink-0 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
                </svg>
                <span className="text-sm">Organized by {event.organizer.name}</span>
              </div>
            )}
          </Card>

          {event.description && (
            <div>
              <h2 className="text-lg font-semibold text-gray-900 mb-2">About This Event</h2>
              <p className="text-gray-600 text-sm whitespace-pre-wrap leading-relaxed">{event.description}</p>
            </div>
          )}
        </div>

        <div className="lg:w-80 space-y-4">
          <Card padding="md" className="space-y-4">
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium text-gray-700">Capacity</span>
                <Badge
                  variant={isFull ? 'danger' : utilization >= 80 ? 'warning' : 'success'}
                  size="sm"
                >
                  {utilization}% full
                </Badge>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2.5 overflow-hidden">
                <div
                  className={cn('rounded-full h-2.5 transition-all duration-300', progressColor)}
                  style={{ width: `${Math.min(utilization, 100)}%` }}
                />
              </div>
              <p className="text-sm text-gray-500 mt-2">
                {event.registrationsCount ?? 0} of {event.capacity} spots filled
              </p>
              {spotsRemaining > 0 && (
                <p className="text-sm font-medium text-green-600 mt-0.5">
                  {spotsRemaining} spot{spotsRemaining !== 1 ? 's' : ''} remaining
                </p>
              )}
            </div>

            {!isAuthenticated ? (
              <Link to={`/login?redirect=${encodeURIComponent(`/events/${event.id}`)}`}>
                <Button variant="primary" className="w-full">
                  Login to Register
                </Button>
              </Link>
            ) : regsLoading ? (
              <Button variant="outline" disabled className="w-full">
                Checking registration...
              </Button>
            ) : myRegistration ? (
              <div className="space-y-3">
                <Badge variant="success" size="md" className="w-full justify-center py-1.5">
                  <svg className="w-4 h-4 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  You&apos;re registered!
                </Badge>
                <Button
                  variant="outline"
                  className="w-full"
                  size="sm"
                  onClick={() => setShowCancelConfirm(true)}
                >
                  Cancel Registration
                </Button>
              </div>
            ) : isFull ? (
              <Button variant="outline" disabled className="w-full">
                Event Full
              </Button>
            ) : (
              <Button
                variant="primary"
                className="w-full"
                loading={registerMutation.isPending}
                onClick={() => registerMutation.mutate()}
              >
                Register Now
              </Button>
            )}
          </Card>
        </div>
      </div>

      <Modal
        open={showCancelConfirm}
        onClose={() => setShowCancelConfirm(false)}
        title="Cancel Registration"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setShowCancelConfirm(false)}>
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
          Are you sure you want to cancel your registration for <strong>{event.title}</strong>?
        </p>
      </Modal>
    </div>
  )
}
